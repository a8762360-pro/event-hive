import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { booking_event } from "./booking.interface";

const booking_event = async (user_id: number | string, payload: booking_event) => {
    const { event_id, tickets_booked } = payload;
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventRes = await client.query(
            "SELECT * FROM events WHERE id = $1 FOR UPDATE",
            [ event_id ]
        );

        const event = eventRes.rows[ 0 ];
        if (!event) {
            throw new AppError("event not found", 404);
        }

        if (Number(event.organizer_id) === Number(user_id)) {
            throw new AppError("organizers cannot book their own events", 403);
        }

        if (new Date(event.date).getTime() < Date.now()) {
            throw new AppError("has already passed", 400);
        }

        if (Number(event.available_seats) < tickets_booked) {
            throw new AppError("insufficient seats", 400);
        }

        const total_price = tickets_booked * Number(event.price);
        const updated_seats = Number(event.available_seats) - tickets_booked;

        await client.query(
            "UPDATE events SET available_seats = $1 WHERE id = $2",
            [ updated_seats, event_id ]
        );

        const bookingRes = await client.query(
            `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
             VALUES ($1, $2, $3, $4, 'confirmed')
             RETURNING *`,
            [ event_id, user_id, tickets_booked, total_price ]
        );

        await client.query("COMMIT");
        return bookingRes.rows[ 0 ];
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
};

const get_user_booking = async (user_id: number) => {
    const result = await pool.query(
        `SELECT
            b.id,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at,
            e.id AS event_id,
            e.title AS event_title,
            e.date AS event_date,
            e.location AS event_location
         FROM bookings b
         INNER JOIN events e ON b.event_id = e.id
         WHERE b.attendee_id = $1
         ORDER BY b.created_at DESC`,
        [ user_id ]
    );

    return result.rows.map((row) => ({
        id: row.id,
        event: {
            id: row.event_id,
            title: row.event_title,
            date: row.event_date,
            location: row.event_location,
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at,
    }));
};

const cancle_booking = async (booking_id: number, user_id: number) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const get_booking_query = await client.query(
            `SELECT * FROM bookings WHERE id = $1 FOR UPDATE`,
            [ booking_id ]
        );

        const booking_data = get_booking_query.rows[ 0 ];
        if (!booking_data) {
            throw new AppError("Not Found", 404);
        }

        if (Number(user_id) !== Number(booking_data.attendee_id)) {
            throw new AppError("Forbidden", 403);
        }

        if (booking_data.status === "cancelled") {
            throw new AppError("Conflict", 409);
        }

        const get_event_query = await client.query(
            `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
            [ booking_data.event_id ]
        );

        const event_data = get_event_query.rows[ 0 ];
        if (!event_data) {
            throw new AppError("Event Not Found", 404);
        }

        const event_time = new Date(event_data.date).getTime();
        if (Number.isNaN(event_time) || event_time < Date.now()) {
            throw new AppError("Bad Request", 400);
        }

        const restored_seats =
            Number(event_data.available_seats) + Number(booking_data.tickets_booked);

        await client.query(
            `UPDATE events SET available_seats = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
            [ restored_seats, booking_data.event_id ]
        );
        const update_time_cancle = await client.query(
            `UPDATE bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`,
            [ "cancelled", booking_id ]
        );
        
        await client.query("COMMIT");
        return update_time_cancle.rows[ 0 ];
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
};

export const book_event_services = {
    booking_event,
    get_user_booking,
    cancle_booking,
};