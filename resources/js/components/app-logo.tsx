export default function AppLogo() {
    return (
        <div className="flex items-center gap-2.5">
            <img
                src="/images/eventsphere-logo.jpg"
                alt="EventSphere Logo"
                className="size-9 rounded-lg object-cover"
            />
            <div className="grid flex-1 text-left">
                <span className="truncate bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-sm leading-tight font-bold text-transparent">
                    EventSphere
                </span>
                <span className="truncate text-[10px] font-medium text-muted-foreground">
                    Event Management System
                </span>
            </div>
        </div>
    );
}
