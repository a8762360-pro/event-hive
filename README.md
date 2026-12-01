## Backend Development Summary (Bookings & Events)

This section covers recent backend updates for the event and booking management system, focusing on data formatting, validation, and centralized error handling.

### Key Updates

**Event Creation (`create_event`):** Added validation for required fields (`title`, `description`, `category`, `date`, `location`, `total_seats`, `price`) and set `available_seats` based on `total_seats` when inserting a new event.

 **User Bookings API (`get_user_booking`):** Fixed query handling to return all matching bookings as an array instead of a single row, and mapped each booking with its related `event` details (`id`, `title`, `date`, `location`).
 
 **Booking Cancellation (`cancle_booking`):** Added checks for booking existence, ownership (`attendee_id`), duplicate cancellation (`409` conflict), and expired event dates before updating the booking status to `"cancelled"`.
 
 **Centralized Error Handling:** Replaced manual status responses in controllers with `next(error)` so errors flow cleanly into `global_error_handler` with proper status codes and clear messages.