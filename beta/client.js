import {track} from "../components/insights/visitor";
import Owner from "../components/insights/owner";
import {createRoot} from "react-dom/client";
import Match from "../components/match/game";
track();
createRoot(document.getElementById("root")).render(location.search==="?owner"?<Owner localOnly/>:<Match hosted/>);
