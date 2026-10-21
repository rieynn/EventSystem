export function GalaxyBackground() {
    return (
        <div className="galaxy-background" aria-hidden="true">
            <div className="galaxy-background__nebula" />
            <div className="galaxy-background__stars galaxy-background__stars--distant" />
            <div className="galaxy-background__stars galaxy-background__stars--near" />
            <div className="galaxy-background__twinkles" />
            <div className="galaxy-background__meteors">
                <span className="galaxy-background__meteor galaxy-background__meteor--one" />
                <span className="galaxy-background__meteor galaxy-background__meteor--two" />
            </div>
        </div>
    );
}
