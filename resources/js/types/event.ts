import { User } from './auth';

export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';

export type Event = {
    id: number;
    title: string;
    description: string;
    category: string;
    location: string;
    event_date: string;
    end_date?: string | null;
    capacity: number;
    status: EventStatus;
    image_url?: string | null;
    created_by: number;
    created_at: string;
    updated_at: string;
    registered_count?: number;
    available_seats?: number;
    is_registered?: boolean;
    creator?: User;
    registrations?: EventRegistration[];
    present_count?: number;
    absent_count?: number;
    not_marked_count?: number;
    registered_participants_count?: number;
    attendance_rate?: number;
};

export type EventRegistration = {
    id: number;
    event_id: number;
    user_id: number;
    status: 'registered' | 'attended' | 'cancelled';
    ticket_code: string;
    registered_at: string;
    created_at: string;
    updated_at: string;
    event?: Event;
    user?: User;
};

export type PaginatedData<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url?: string | null;
    next_page_url?: string | null;
    first_page_url?: string | null;
    last_page_url?: string | null;
    links: {
        url: string | null;
        label: string;
        active: boolean;
    }[];
};
