import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { booking_event } from "./booking.interface";

const booking_event = async (user_id: string, payload: booking_event) => {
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
            throw new AppError("event already passed", 400);
        }

        if (event.available_seats < tickets_booked) {
            throw new AppError("insufficient seats", 400);
        }

        const total_price = tickets_booked * Number(event.price);
        const updated_seats = event.available_seats - tickets_booked;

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

    const get_booking_query = await pool.query(`
        SELECT * FROM bookings WHERE id=$1`, [ booking_id ]);

    const booking_data = get_booking_query.rows[ 0 ];

    if (!booking_data) {
        throw new AppError("Not Found", 404);
    }

    const attendee_id = booking_data.attendee_id;

    if (user_id !== Number(attendee_id)) {
        throw new AppError("Forbidden", 403)
    }

    const booking_status = booking_data.status;

    if (booking_status === "cancelled") {
        throw new AppError("Conflict", 409);
    }


    const get_event_query = await pool.query(`
        SELECT * FROM events WHERE id=$1`, [ booking_data.event_id ]);

    const event_data = get_event_query.rows[ 0 ];

    const event_time = event_data.date;

    const now_time = new Date();

    if (Number.isNaN(event_time) || event_time < now_time) {
         throw new AppError("Bad Request", 400)
    };


    const update_time_cancle = await pool.query(`
        UPDATE bookings SET status=$1 WHERE id=$2 RETURNING *`, [ "cancelled", booking_id ])


    console.log("event date", event_time)

    return update_time_cancle.rows[0]
}

export const book_event_services = {
    booking_event, get_user_booking, cancle_booking
}