import type { RequestHandler } from "express";
import { book_event_services } from "./booking.service";

const booking_event_tickets: RequestHandler = async (req, res, next) => {
    try {
        const user_id = req.user?.id;
        if (!user_id) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const { event_id, tickets_booked } = req.body ?? {};

        if (event_id === undefined || tickets_booked === undefined) {
            return res.status(400).json({
                success: false,
                message: "validation failure",
            });
        }

        const eventId = Number(event_id);
        const tickets = Number(tickets_booked);

        if (!Number.isInteger(eventId) || eventId <= 0 || !Number.isInteger(tickets) || tickets <= 0) {
            return res.status(400).json({
                success: false,
                message: "validation failure",
            });
        }

        const result = await book_event_services.booking_event(user_id, {
            event_id: eventId,
            tickets_booked: tickets,
        });

        return res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: result,
        });
    } catch (error) {
        next(error)

    }
};



const get_user_booking: RequestHandler = async (req, res, next) => {
    try {
        const user_id = Number(req.user?.id);

        if (!user_id) {
            res.status(400).json({
                success: false,
                message: "unauthorized",
            });
            return;
        }

        const bookings = await book_event_services.get_user_booking(user_id)

        if (!bookings) {
            res.status(400).json({
                success: false,
                message: "unauthorized",
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: "Bookings retrieved successfully",
            data: `bookings`
        })

    } catch (error) {
        next(error)

    }
}


const calcle_booking: RequestHandler = async (req, res, next) => {
    try {

        const booking_id = Number(req.params.id);
        if (Number.isNaN(booking_id) || booking_id < 0) {
            res.status(400).json({
                success: false,
                message: "invalid id"
            });
            return;
        }

        const user_id = Number(req.user?.id);
        if(Number.isNaN(user_id) || user_id < 0){
            res.status(400).json({
                success: false,
                message: "unauthorized"
            });
            return;
        }

        const result = await book_event_services.cancle_booking(booking_id, user_id)

        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: result
        })
    } catch (error) {
        next(error)
    }
}

export const booking_controller = {
    booking_event_tickets, get_user_booking, calcle_booking
}