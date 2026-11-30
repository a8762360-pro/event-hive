import type { RequestHandler } from "express";
import { event_service } from "./event.service";

const create_event: RequestHandler = async (req, res, next) => {
    try {
        const organizer_id = req.user?.id;
        console.log(req.user)

        if (!organizer_id) {

            throw new Error("user id missing")
        }

        const result = await event_service.create_event({
            ...req.body,
            organizer_id,
        });

        res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: result,
        });
    } catch (error) {
        next(error)
    }
};


const get_all_events: RequestHandler = async (req, res) => {
    try {

        const result = await event_service.get_all_events()
        res.status(200).json({
            success: true,
            message: "Events retrieved successfully",
            data: result,
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: error?.message || "Failed to create event",
        });
    }
}


const get_single_event: RequestHandler = async (req, res, next) => {
    try {

        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
            res.status(400).json({
                success: false,
                message: "invalid id",
            });
            return;
        };

        const result = await event_service.get_single_event(id as string | number)
        if (!result) {
            res.status(404).json({
                success: false,
                message: "event not found",
            });
            return;
        }

        const { event, organizer } = result;

        const formattedData = {
            id: event.id,
            title: event.title,
            description: event.description,
            category: event.category,
            date: event.date,
            location: event.location,
            total_seats: event.total_seats,
            available_seats: event.available_seats,
            price: event.price,
            organizer_id: event.organizer_id,
            organizer: organizer || null,
            created_at: event.created_at,
            updated_at: event.updated_at
        };

        res.status(200).json({
            success: true,
            message: "Event retrieved successfully",
            data: formattedData,
        });
    } catch (error: any) {
       next(error)
    }
}


const update_event: RequestHandler = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const user_id = req.user?.id;

        if (Number.isNaN(id) || id <= 0) {
            res.status(400).json({
                success: false,
                message: "validation failure",
            });
            return;
        }


        if (!user_id) {
            res.status(401).json({
                success: false,
                message: "unauthorized user"
            });
            return;
        }


        const result = await event_service.update_event(id, user_id, req.body)


    

        res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: result
        });

    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: error?.message || "Failed to update event",
        });
    }
}

const delete_event: RequestHandler = async (req, res, next) => {
    try {

        const id = Number(req.params.id);
        if (Number.isNaN(id) || id < 0) {
            res.status(400).json({
                success: false,
                message: "invalid id"
            })
            return;
        }
        console.log(id)

        const user_id = Number(req.user?.id);

        if (Number.isNaN(user_id) || id < 0) {
            res.status(400).json({
                success: false,
                message: "unauthorized"
            })
            return;
        }

        const result = await event_service.delete_event(id, user_id);
        res.status(200).json({
            success: true,
            message: "Event deleted successfully",
            data: null
        })

    } catch (error) {
        next(error)
        // res.status(error?.statusCode || 500).json({
        //     success: false,
        //     message: error?.message || "event deleted failed",
        // })
    }
}


export const event_controller = {
    create_event, get_all_events, get_single_event, update_event,
    delete_event
};