import LoaderStyle from "../css/loader.module.css";
export default function Loader() {
    return (
        <div className={LoaderStyle.loaderOverlay}>
            <div className={LoaderStyle.loader}></div>
        </div>
    );
}