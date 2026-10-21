import "../css/loader.css"
export default function Loader() {
    return (
        <div className="container">
            <div className="loader">
                <div className="cube-wrapper">
                    <div className="cube"></div>
                    <div className="cube"></div>
                    <div className="cube"></div>
                    <div className="cube"></div>
                </div>
            </div>
        </div>
    );
}