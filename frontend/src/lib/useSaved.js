/* The saved cities of the account. In the demo the first save opens a guest account by itself. */
import { useCallback, useEffect, useState } from "react";
import { api, DEMO } from "../api";
import { useAuth } from "../Context/AuthContext";

export default function useSaved() {
  const { token, signIn, forget } = useAuth();
  const [cities, setCities] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    async (key = token) => {
      try {
        setCities(await api("/user/cities", { token: key }));
        setError("");
      } catch (problem) {
        if (problem.status === 401) forget();
        else setError(problem.message);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [token],
  );

  useEffect(() => {
    if (token) load();
    else setCities(null);
  }, [token, load]);

  const save = async (id) => {
    const key = token ?? (await signIn("/demo/login"));
    await api("/user/add-city", { token: key, body: { city_id: id } });
    await load(key);
  };

  const remove = async (id) => {
    await api("/user/remove-city", { token, body: { city_id: id } });
    await load();
  };

  return { cities, error, load, save, remove, canSave: Boolean(token) || DEMO };
}
