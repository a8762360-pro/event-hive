import { Router } from "express";
import { event_controller } from "./event.controller";
import { auth } from "../../middleware/auth.middleware";

const event_router = Router();

event_router.post(
    "/",
    auth.verify_token,
    auth.authorizes_roles("organizer"),
    event_controller.create_event
);
event_router.get("/", event_controller.get_all_events);
event_router.get("/:id", event_controller.get_single_event);
event_router.patch(
    "/:id",
    auth.verify_token,
    auth.authorizes_roles("organizer"),
    event_controller.update_event
);
event_router.delete(
    "/:id",
    auth.verify_token,
    auth.authorizes_roles("organizer"),
    event_controller.delete_event
);

export default event_router;