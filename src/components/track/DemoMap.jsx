import { useEffect, useMemo, useState } from "react";
import TrackMap from "./TrackMap.jsx";

// a sample trip in Karachi, only to show visitors how tracking looks
const STORE = { lat: 24.8934, lng: 67.0725 };
const HOME = { lat: 24.9121, lng: 67.1049 };

/** Sample map for visitors who have not signed in: a rider drives from the store to the home, again and again. */
export default function DemoMap() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((v) => (v + 0.02) % 1), 600);
    return () => clearInterval(id);
  }, []);
  const rider = useMemo(() => ({ lat: STORE.lat + (HOME.lat - STORE.lat) * t, lng: STORE.lng + (HOME.lng - STORE.lng) * t }), [t]);
  return <TrackMap store={STORE} destination={HOME} rider={rider} />;
}
