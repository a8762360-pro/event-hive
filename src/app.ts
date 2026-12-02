import express from "express";
import cors from "cors";
import auth_router from "./module/auth/auth.route";
import event_router from "./module/event/event.route";
import bookint_router from "./module/booking/booking.route";
import global_error_handler from "./middleware/global.errorHandler";

const app = express();

app.use(express.json());
app.use(cors());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
    res.json({
        message: "eventHub is running",
    });
});

app.use("/api/v1/auth", auth_router);
app.use("/api/v1/events", event_router);
app.use("/api/v1/bookings", bookint_router);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
    });
});

app.use(global_error_handler);

export default app;