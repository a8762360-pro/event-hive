export interface create_event {
    "title": string,
    "description": string,
    "category": string,
    "date": string,
    "location": string,
    "total_seats": number,
    "price": number,
    organizer_id: number,
}

export interface event_update {
    title?: string;
    description?: string;
    category?: string;
    date?: string;
    location?: string;
    total_seats?: number;
    price?: number;
}