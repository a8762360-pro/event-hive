var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
var config, config_default;
var init_config = __esm({
  "src/config/index.ts"() {
    "use strict";
    dotenv.config({ path: path.join(process.cwd(), ".env") });
    config = {
      port: process.env.PORT,
      db_url: process.env.DB_CONNECTION_URL,
      jwt_secret: process.env.JWT_SECRET
    };
    config_default = config;
  }
});

// src/config/db.ts
import { Pool } from "pg";
var pool;
var init_db = __esm({
  "src/config/db.ts"() {
    "use strict";
    init_config();
    pool = new Pool({
      connectionString: config_default.db_url
    });
  }
});

// src/utils/AppError.ts
var AppError;
var init_AppError = __esm({
  "src/utils/AppError.ts"() {
    "use strict";
    AppError = class _AppError extends Error {
      statusCode;
      constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
        Object.setPrototypeOf(this, _AppError.prototype);
      }
    };
  }
});

// src/utils/jwt_helpers.ts
import jwt from "jsonwebtoken";
var genarate_token, verify_token, jwt_helpers;
var init_jwt_helpers = __esm({
  "src/utils/jwt_helpers.ts"() {
    "use strict";
    init_config();
    genarate_token = (payload) => {
      return jwt.sign(payload, config_default.jwt_secret, {
        expiresIn: "7d"
      });
    };
    verify_token = (token) => {
      return jwt.verify(token, config_default.jwt_secret);
    };
    jwt_helpers = {
      genarate_token,
      verify_token
    };
  }
});

// src/utils/password_helper.ts
import bcrypt from "bcrypt";
var hash_password, compare_password, password_helpars;
var init_password_helper = __esm({
  "src/utils/password_helper.ts"() {
    "use strict";
    hash_password = async (password) => {
      const hash_pass = await bcrypt.hash(password, 8);
      return hash_pass;
    };
    compare_password = async (plain_password, hash_password2) => {
      return await bcrypt.compare(plain_password, hash_password2);
    };
    password_helpars = {
      hash_password,
      compare_password
    };
  }
});

// src/module/auth/auth.service.ts
var register, login, auth_services;
var init_auth_service = __esm({
  "src/module/auth/auth.service.ts"() {
    "use strict";
    init_db();
    init_AppError();
    init_jwt_helpers();
    init_password_helper();
    register = async (payLoad) => {
      const { name, email, password, role } = payLoad;
      const hash_password2 = await password_helpars.hash_password(password);
      const result = await pool.query(
        `
        INSERT INTO users(
        name, email, password, role)
        VALUES($1,$2, $3, $4) RETURNING *`,
        [name, email, hash_password2, role]
      );
      delete result.rows[0].password;
      return result.rows[0];
    };
    login = async (email, password) => {
      const if_user_exists = await pool.query(
        `SELECT * FROM users WHERE email = $1`,
        [email]
      );
      const user = if_user_exists.rows[0];
      if (!user) {
        throw new AppError("invalid email or password", 401);
      }
      const isPasswordMatched = await password_helpars.compare_password(
        password,
        user.password
      );
      if (!isPasswordMatched) {
        throw new AppError("invalid email or password", 401);
      }
      delete user.password;
      delete user.updated_at;
      delete user.created_at;
      const token = await jwt_helpers.genarate_token(user);
      return { user, token };
    };
    auth_services = {
      register,
      login
    };
  }
});

// src/module/auth/auth.controller.ts
var user_register, user_login, auth_controller;
var init_auth_controller = __esm({
  "src/module/auth/auth.controller.ts"() {
    "use strict";
    init_auth_service();
    user_register = async (req, res) => {
      try {
        const result = await auth_services.register(req.body);
        console.log(req.body);
        res.status(201).json({
          success: true,
          message: "User registered successfully",
          data: result
        });
      } catch (error) {
        res.status(400).json({
          success: false,
          message: " email already registered"
        });
      }
    };
    user_login = async (req, res, next) => {
      try {
        const { email, password } = req.body;
        const { user, token } = await auth_services.login(email, password);
        res.status(200).json({
          success: true,
          message: "Login  successfully",
          data: {
            token,
            user
          }
        });
      } catch (error) {
        next(error);
      }
    };
    auth_controller = {
      user_register,
      user_login
    };
  }
});

// src/module/auth/auth.route.ts
import { Router } from "express";
var auth_router, auth_route_default;
var init_auth_route = __esm({
  "src/module/auth/auth.route.ts"() {
    "use strict";
    init_auth_controller();
    auth_router = Router();
    auth_router.post("/signup", auth_controller.user_register);
    auth_router.get("/login", auth_controller.user_login);
    auth_route_default = auth_router;
  }
});

// src/module/event/event.service.ts
var create_event, get_all_events, get_single_event, update_event, delete_event, event_service;
var init_event_service = __esm({
  "src/module/event/event.service.ts"() {
    "use strict";
    init_db();
    init_AppError();
    create_event = async (payload) => {
      const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
        organizer_id
      } = payload;
      if (!title || !description || !category || !date || !location || !total_seats || price === void 0 || price === null) {
        throw new AppError("All event fields are required", 401);
      }
      const available_seats = total_seats;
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
          total_seats,
          available_seats,
          price,
          organizer_id
        ]
      );
      return result.rows[0];
    };
    get_all_events = async () => {
      const result = await pool.query(`
        SELECT * FROM events`);
      return result.rows;
    };
    get_single_event = async (id) => {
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
    update_event = async (event_id, user_id, payload) => {
      const allowed_fields = [
        "title",
        "description",
        "category",
        "date",
        "location",
        "total_seats",
        "price"
      ];
      const entries = Object.entries(payload).filter(
        ([key, value]) => allowed_fields.includes(key) && value !== void 0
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
          await client.query("ROLLBACK");
          throw new AppError("not the owner", 403);
        }
        const set_clauses = [];
        const values = [];
        let param_index = 1;
        for (const [key, value] of entries) {
          if (key === "total_seats") {
            const new_total_seats = Number(value);
            if (Number.isNaN(new_total_seats) || new_total_seats <= 0) {
              await client.query("ROLLBACK");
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
              await client.query("ROLLBACK");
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
    delete_event = async (id, user_id) => {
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
        const hasConfirmed = bookingsRes.rows.some((row) => row.status === "confirmed");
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
    event_service = {
      create_event,
      get_all_events,
      get_single_event,
      update_event,
      delete_event
    };
  }
});

// src/module/event/event.controller.ts
var create_event2, get_all_events2, get_single_event2, update_event2, delete_event2, event_controller;
var init_event_controller = __esm({
  "src/module/event/event.controller.ts"() {
    "use strict";
    init_event_service();
    create_event2 = async (req, res, next) => {
      try {
        const organizer_id = req.user?.id;
        console.log(req.user);
        if (!organizer_id) {
          throw new Error("user id missing");
        }
        const result = await event_service.create_event({
          ...req.body,
          organizer_id
        });
        res.status(201).json({
          success: true,
          message: "Event created successfully",
          data: result
        });
      } catch (error) {
        next(error);
      }
    };
    get_all_events2 = async (req, res) => {
      try {
        const result = await event_service.get_all_events();
        res.status(200).json({
          success: true,
          message: "Events retrieved successfully",
          data: result
        });
      } catch (error) {
        res.status(400).json({
          success: false,
          message: error?.message || "Failed to create event"
        });
      }
    };
    get_single_event2 = async (req, res, next) => {
      try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id <= 0) {
          res.status(400).json({
            success: false,
            message: "invalid id"
          });
          return;
        }
        ;
        const result = await event_service.get_single_event(id);
        if (!result) {
          res.status(404).json({
            success: false,
            message: "event not found"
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
          data: formattedData
        });
      } catch (error) {
        next(error);
      }
    };
    update_event2 = async (req, res) => {
      try {
        const id = Number(req.params.id);
        const user_id = req.user?.id;
        if (Number.isNaN(id) || id <= 0) {
          res.status(400).json({
            success: false,
            message: "validation failure"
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
        const result = await event_service.update_event(id, user_id, req.body);
        res.status(200).json({
          success: true,
          message: "Event updated successfully",
          data: result
        });
      } catch (error) {
        res.status(400).json({
          success: false,
          message: error?.message || "Failed to update event"
        });
      }
    };
    delete_event2 = async (req, res, next) => {
      try {
        const id = Number(req.params.id);
        if (Number.isNaN(id) || id < 0) {
          res.status(400).json({
            success: false,
            message: "invalid id"
          });
          return;
        }
        console.log(id);
        const user_id = Number(req.user?.id);
        if (Number.isNaN(user_id) || id < 0) {
          res.status(400).json({
            success: false,
            message: "unauthorized"
          });
          return;
        }
        const result = await event_service.delete_event(id, user_id);
        res.status(200).json({
          success: true,
          message: "Event deleted successfully",
          data: null
        });
      } catch (error) {
        next(error);
      }
    };
    event_controller = {
      create_event: create_event2,
      get_all_events: get_all_events2,
      get_single_event: get_single_event2,
      update_event: update_event2,
      delete_event: delete_event2
    };
  }
});

// src/middleware/auth.middleware.ts
var verify_token2, authorizes_roles, auth;
var init_auth_middleware = __esm({
  "src/middleware/auth.middleware.ts"() {
    "use strict";
    init_jwt_helpers();
    verify_token2 = async (req, res, next) => {
      const auth_header = req.headers.authorization;
      if (!auth_header) {
        res.status(401).json({
          success: false,
          message: "unauthorized access"
        });
        return;
      }
      try {
        const decoded = jwt_helpers.verify_token(auth_header);
        req.user = decoded;
        next();
      } catch (error) {
        res.status(401).json({
          success: false,
          message: "unauthorized access"
        });
        return;
      }
    };
    authorizes_roles = (...roles) => {
      return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
          res.status(401).json({
            success: false,
            message: "Unauthorized: User not found!"
          });
          return;
        }
        next();
      };
    };
    auth = { verify_token: verify_token2, authorizes_roles };
  }
});

// src/module/event/event.route.ts
import { Router as Router2 } from "express";
var event_router, event_route_default;
var init_event_route = __esm({
  "src/module/event/event.route.ts"() {
    "use strict";
    init_event_controller();
    init_auth_middleware();
    event_router = Router2();
    event_router.post("/", auth.verify_token, event_controller.create_event);
    event_router.get("/", event_controller.get_all_events);
    event_router.get("/:id", event_controller.get_single_event);
    event_router.patch("/:id", auth.verify_token, auth.authorizes_roles("organizer"), event_controller.update_event);
    event_router.delete("/:id", auth.verify_token, auth.authorizes_roles("organizer"), event_controller.delete_event);
    event_route_default = event_router;
  }
});

// src/module/booking/booking.service.ts
var booking_event, get_user_booking, cancle_booking, book_event_services;
var init_booking_service = __esm({
  "src/module/booking/booking.service.ts"() {
    "use strict";
    init_db();
    init_AppError();
    booking_event = async (user_id, payload) => {
      const { event_id, tickets_booked } = payload;
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const eventRes = await client.query(
          "SELECT * FROM events WHERE id = $1 FOR UPDATE",
          [event_id]
        );
        const event = eventRes.rows[0];
        if (!event) {
          throw new AppError("event not found", 404);
        }
        if (Number(event.organizer_id) === Number(user_id)) {
          throw new AppError("organizers cannot book their own events", 403);
        }
        if (new Date(event.date).getTime() < Date.now()) {
          throw new AppError("has already passed", 400);
        }
        if (event.available_seats < tickets_booked) {
          throw new AppError("insufficient seats", 400);
        }
        const total_price = tickets_booked * Number(event.price);
        const updated_seats = event.available_seats - tickets_booked;
        await client.query(
          "UPDATE events SET available_seats = $1 WHERE id = $2",
          [updated_seats, event_id]
        );
        const bookingRes = await client.query(
          `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
         VALUES ($1, $2, $3, $4, 'confirmed')
         RETURNING *`,
          [event_id, user_id, tickets_booked, total_price]
        );
        await client.query("COMMIT");
        return bookingRes.rows[0];
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    };
    get_user_booking = async (user_id) => {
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
        [user_id]
      );
      return result.rows.map((row) => ({
        id: row.id,
        event: {
          id: row.event_id,
          title: row.event_title,
          date: row.event_date,
          location: row.event_location
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at
      }));
    };
    cancle_booking = async (booking_id, user_id) => {
      const get_booking_query = await pool.query(`
        SELECT * FROM bookings WHERE id=$1`, [booking_id]);
      const booking_data = get_booking_query.rows[0];
      if (!booking_data) {
        throw new AppError("Not Found", 404);
      }
      const attendee_id = booking_data.attendee_id;
      if (user_id !== Number(attendee_id)) {
        throw new AppError("Forbidden", 403);
      }
      const booking_status = booking_data.status;
      if (booking_status === "cancelled") {
        throw new AppError("Conflict", 409);
      }
      const get_event_query = await pool.query(`
        SELECT * FROM events WHERE id=$1`, [booking_data.event_id]);
      const event_data = get_event_query.rows[0];
      const event_time = event_data.date;
      const now_time = /* @__PURE__ */ new Date();
      if (Number.isNaN(event_time) || event_time < now_time) {
        throw new AppError("Bad Request", 400);
      }
      ;
      const update_time_cancle = await pool.query(`
        UPDATE bookings SET status=$1 WHERE id=$2 RETURNING *`, ["cancelled", booking_id]);
      console.log("event date", event_time);
      return update_time_cancle.rows[0];
    };
    book_event_services = {
      booking_event,
      get_user_booking,
      cancle_booking
    };
  }
});

// src/module/booking/booking.controller.ts
var booking_event_tickets, get_user_booking2, calcle_booking, booking_controller;
var init_booking_controller = __esm({
  "src/module/booking/booking.controller.ts"() {
    "use strict";
    init_booking_service();
    booking_event_tickets = async (req, res, next) => {
      try {
        const user_id = req.user?.id;
        if (!user_id) {
          return res.status(401).json({
            success: false,
            message: "Unauthorized"
          });
        }
        const { event_id, tickets_booked } = req.body ?? {};
        if (event_id === void 0 || tickets_booked === void 0) {
          return res.status(400).json({
            success: false,
            message: "validation failure"
          });
        }
        const eventId = Number(event_id);
        const tickets = Number(tickets_booked);
        if (!Number.isInteger(eventId) || eventId <= 0 || !Number.isInteger(tickets) || tickets <= 0) {
          return res.status(400).json({
            success: false,
            message: "validation failure"
          });
        }
        const result = await book_event_services.booking_event(user_id, {
          event_id: eventId,
          tickets_booked: tickets
        });
        return res.status(201).json({
          success: true,
          message: "Tickets booked successfully",
          data: result
        });
      } catch (error) {
        next(error);
      }
    };
    get_user_booking2 = async (req, res, next) => {
      try {
        const user_id = Number(req.user?.id);
        if (!user_id) {
          res.status(400).json({
            success: false,
            message: "unauthorized"
          });
          return;
        }
        const bookings = await book_event_services.get_user_booking(user_id);
        if (!bookings) {
          res.status(400).json({
            success: false,
            message: "unauthorized"
          });
          return;
        }
        res.status(200).json({
          success: true,
          message: "Bookings retrieved successfully",
          data: bookings
        });
      } catch (error) {
        next(error);
      }
    };
    calcle_booking = async (req, res, next) => {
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
        if (Number.isNaN(user_id) || user_id < 0) {
          res.status(400).json({
            success: false,
            message: "unauthorized"
          });
          return;
        }
        const result = await book_event_services.cancle_booking(booking_id, user_id);
        res.status(200).json({
          success: true,
          message: "Booking cancelled successfully",
          data: result
        });
      } catch (error) {
        next(error);
      }
    };
    booking_controller = {
      booking_event_tickets,
      get_user_booking: get_user_booking2,
      calcle_booking
    };
  }
});

// src/module/booking/booking.route.ts
import { Router as Router3 } from "express";
var bookint_router, booking_route_default;
var init_booking_route = __esm({
  "src/module/booking/booking.route.ts"() {
    "use strict";
    init_auth_middleware();
    init_booking_controller();
    bookint_router = Router3();
    bookint_router.post("/", auth.verify_token, auth.authorizes_roles("attendee", "organizer"), booking_controller.booking_event_tickets);
    bookint_router.get("/", auth.verify_token, booking_controller.get_user_booking);
    bookint_router.patch("/:id/cancle", auth.verify_token, auth.authorizes_roles("attendee", "organizer"), booking_controller.calcle_booking);
    booking_route_default = bookint_router;
  }
});

// src/middleware/global.errorHandler.ts
var global_error_handler, global_errorHandler_default;
var init_global_errorHandler = __esm({
  "src/middleware/global.errorHandler.ts"() {
    "use strict";
    global_error_handler = (err, req, res, next) => {
      let statusCode = err?.statusCode || 500;
      let message = err?.message || "Internal server error";
      if (err?.code === "22P02") {
        statusCode = 400;
        message = "Invalid input format";
      } else if (err?.code === "23505") {
        statusCode = 409;
        message = "Duplicate record already exists";
      }
      res.status(statusCode).json({
        success: false,
        message
      });
    };
    global_errorHandler_default = global_error_handler;
  }
});

// src/app.ts
import express from "express";
import cors from "cors";
var app, app_default;
var init_app = __esm({
  "src/app.ts"() {
    "use strict";
    init_auth_route();
    init_event_route();
    init_booking_route();
    init_global_errorHandler();
    app = express();
    app.use(express.json());
    app.use(cors());
    app.use(express.urlencoded({ extended: true }));
    app.get("/", (req, res) => {
      res.json({
        message: "eventHub is running"
      });
    });
    app.use("/api/v1/auth", auth_route_default);
    app.use("/api/v1/events", event_route_default);
    app.use("/api/v1/bookings", booking_route_default);
    app.use(global_errorHandler_default);
    app_default = app;
  }
});

// src/config/initDB.ts
var create_table, init_database;
var init_initDB = __esm({
  "src/config/initDB.ts"() {
    "use strict";
    init_db();
    create_table = `
CREATE TABLE IF NOT EXISTS users(
   id SERIAL PRIMARY KEY,
   name VARCHAR(100) NOT NULL,
   email VARCHAR(150) UNIQUE NOT NULL,
   password VARCHAR(255) NOT NULL,
   role VARCHAR(30) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS events(
   id SERIAL PRIMARY KEY,  
   title VARCHAR(255) NOT NULL,
   description TEXT NOT NULL,
   category VARCHAR(255) NOT NULL,
   date TIMESTAMP NOT NULL,
   location VARCHAR(255) NOT NULL,
   total_seats INT NOT NULL CHECK (total_seats>0),
   available_seats INT NOT NULL CHECK(available_seats >= 0 AND  available_seats<= total_seats),
   price DECIMAL(10,2) NOT NULL CHECK(price >=0),
   organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS bookings(
    id SERIAL PRIMARY KEY,
    event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    attendee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tickets_booked INT NOT NULL CHECK(tickets_booked > 0),
    total_price DECIMAL(10,2) NOT NULL CHECK (total_price >= 0),
    status VARCHAR(50) NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;
    init_database = async () => {
      await pool.query(create_table);
      console.log("Database table created successfully");
    };
  }
});

// src/server.ts
import "express";
var require_server = __commonJS({
  "src/server.ts"() {
    init_app();
    init_config();
    init_initDB();
    var start_server = async () => {
      try {
        init_database();
        console.log("database connected");
        app_default.listen(config_default.port, () => {
          console.log(`server running on port ${config_default.port}`);
        });
      } catch (error) {
        console.log("failed to connect server", error);
      }
    };
    start_server();
  }
});
export default require_server();
//# sourceMappingURL=server.js.map