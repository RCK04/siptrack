import { useEffect, useState } from "react";

import { localDay, sameDay } from "../utils/hydrationDay";

export const useLocalDay = () => {
  const [day, setDay] = useState(localDay);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timeout);
      const now = new Date();
      const next = localDay(now);
      setDay(current => sameDay(current, next) ? current : next);
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timeout = setTimeout(refresh, Math.max(midnight.getTime() - now.getTime(), 250));
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return day;
};
