import {track} from "../components/insights/visitor";
import Owner from "../components/insights/owner";
import {createRoot} from "react-dom/client";
import Shop from "../components/memories/shop";
track();
createRoot(document.getElementById("root")).render(location.search==="?owner"?<Owner localOnly/>:<Shop hosted/>);
