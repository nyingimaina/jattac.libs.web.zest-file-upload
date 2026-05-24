import { useState, useEffect } from "react";

export function useBrowser() {
  const [isBrowser, setIsBrowser] = useState(false);

  useEffect(() => {
    setIsBrowser(true);
  }, []);

  return { isBrowser };
}
