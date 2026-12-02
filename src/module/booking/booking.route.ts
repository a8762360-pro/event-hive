import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { booking_controller } from "./booking.controller";

const bookint_router = Router();

bookint_router.post(
    "/",
    auth.verify_token,
    auth.authorizes_roles("attendee", "organizer"),
    booking_controller.booking_event_tickets
);

bookint_router.get(
    "/",
    auth.verify_token,
    booking_controller.get_user_booking
);

bookint_router.patch(
    "/:id/cancel",
    auth.verify_token,
    auth.authorizes_roles("attendee", "organizer"),
    booking_controller.calcle_booking
);

export default bookint_router;