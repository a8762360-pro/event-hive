import { pool } from "../../config/db";
import type { create_event, event_update } from "./event.interface";
import { AppError } from "../../utils/AppError";

const create_event = async (payload: create_event) => {
    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
        organizer_id,
    } = payload;

    if (
        !title ||
        !description ||
        !category ||
        !date ||
        !location ||
        total_seats === undefined ||
        total_seats === null ||
        price === undefined ||
        price === null
    ) {
        throw new AppError("All event fields are required", 400);
    }

    const seats = Number(total_seats);
    if (Number.isNaN(seats) || seats <= 0) {
        throw new AppError("total_seats must be a positive number", 400);
    }

    const eventPrice = Number(price);
    if (Number.isNaN(eventPrice) || eventPrice < 0) {
        throw new AppError("price must be a valid non-negative number", 400);
    }

    const available_seats = seats;

    const result = await pool.query(
        `INSERT INTO events (
          title,
          description,
          category,
          date,
          location,
          total_seats,
          available_seats,
          price,
          organizer_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING
          id,
          title,
          description,
          category,
          date,
          location,
          total_seats,
          available_seats,
          price,
          organizer_id,
          created_at,
          updated_at`,
        [
            title,
            description,
            category,
            date,
            location,
            seats,
            available_seats,
            eventPrice,
            organizer_id,
        ]
    );

    return result.rows[0];
};

const get_all_events = async (search?: string) => {
    if (search && search.trim() !== "") {
        const term = `%${search.trim()}%`;
        const result = await pool.query(
            `SELECT * FROM events
             WHERE title ILIKE $1
                OR description ILIKE $1
                OR category ILIKE $1
                OR location ILIKE $1
             ORDER BY created_at DESC`,
            [term]
        );
        return result.rows;
    }

    const result = await pool.query(`SELECT * FROM events ORDER BY created_at DESC`);
    return result.rows;
};

const get_single_event = async (id: string | number) => {
    const event_result = await pool.query(
        `SELECT * FROM events WHERE id = $1`,
        [id]
    );

    if (!event_result.rows[0]) {
        return null;
    }

    const event = event_result.rows[0];
    const organizer_id = event.organizer_id;

    const organizer = await pool.query(
        `SELECT id, name, email FROM users WHERE id = $1`,
        [organizer_id]
    );

    return { event, organizer: organizer.rows[0] || null };
};

const update_event = async (
    event_id: number,
    user_id: number,
    payload: Partial<event_update>
) => {
    const allowed_fields: (keyof event_update)[] = [
        "title",
        "description",
        "category",
        "date",
        "location",
        "total_seats",
        "price",
    ];

    const entries = Object.entries(payload).filter(
        ([key, value]) =>
            allowed_fields.includes(key as keyof event_update) && value !== undefined
    );

    if (entries.length === 0) {
        throw new AppError("empty body", 400);
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const event_result = await client.query(
            `SELECT id, organizer_id, total_seats, available_seats
             FROM events
             WHERE id = $1
             FOR UPDATE`,
            [event_id]
        );

        if (event_result.rows.length === 0) {
            throw new AppError("event not found", 404);
        }

        const existing_event = event_result.rows[0];

        if (Number(existing_event.organizer_id) !== Number(user_id)) {
            throw new AppError("not the owner", 403);
        }

        const set_clauses: string[] = [];
        const values: unknown[] = [];
        let param_index = 1;

        for (const [key, value] of entries) {
            if (key === "total_seats") {
                const new_total_seats = Number(value);

                if (Number.isNaN(new_total_seats) || new_total_seats <= 0) {
                    throw new AppError("total_seats must be a positive number", 400);
                }

                const sold_result = await client.query(
                    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
                     FROM bookings
                     WHERE event_id = $1 AND status = 'confirmed'`,
                    [event_id]
                );

                const sold_tickets = Number(sold_result.rows[0]?.sold ?? 0);
                const new_available_seats = new_total_seats - sold_tickets;

                if (new_available_seats < 0) {
                    throw new AppError("total_seats below tickets sold", 400);
                }

                set_clauses.push(`total_seats = $${param_index}`);
                values.push(new_total_seats);
                param_index++;

                set_clauses.push(`available_seats = $${param_index}`);
                values.push(new_available_seats);
                param_index++;
            } else {
                set_clauses.push(`${key} = $${param_index}`);
                values.push(value);
                param_index++;
            }
        }

        set_clauses.push(`updated_at = CURRENT_TIMESTAMP`);
        values.push(event_id);

        const update_query = `
            UPDATE events
            SET ${set_clauses.join(", ")}
            WHERE id = $${param_index}
            RETURNING *
        `;

        const updated_result = await client.query(update_query, values);
        await client.query("COMMIT");

        return updated_result.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const delete_event = async (id: number, user_id: number) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventRes = await client.query(
            "SELECT * FROM events WHERE id = $1 FOR UPDATE",
            [id]
        );

        const event = eventRes.rows[0];
        if (!event) {
            throw new AppError("event not found", 404);
        }

        if (Number(event.organizer_id) !== Number(user_id)) {
            throw new AppError("not the owner", 403);
        }

        const bookingsRes = await client.query(
            "SELECT status FROM bookings WHERE event_id = $1",
            [id]
        );

        const hasConfirmed = bookingsRes.rows.some(
            (row) => row.status === "confirmed"
        );
        if (hasConfirmed) {
            throw new AppError("event has confirmed bookings", 400);
        }

        await client.query("DELETE FROM events WHERE id = $1", [id]);

        await client.query("COMMIT");
        return event;
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
};

export const event_service = {
    create_event,
    get_all_events,
    get_single_event,
    update_event,
    delete_event,
};