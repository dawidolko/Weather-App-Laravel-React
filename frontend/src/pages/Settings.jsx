/* The name and the password of the account, outside the demo only. */
import { Navigate } from "react-router-dom";
import { api } from "../api";
import AuthForm from "../components/AuthForm";
import { useAuth } from "../Context/AuthContext";

const fields = [
  { name: "name", label: "Name", type: "text", autoComplete: "name", required: true },
  { name: "current_password", label: "Current password", hint: "Needed only for a new password", type: "password", autoComplete: "current-password" },
  { name: "password", label: "New password", hint: "Leave empty to keep the old one", type: "password", autoComplete: "new-password", minLength: 6 },
  { name: "password_confirmation", label: "The new password again", type: "password", autoComplete: "new-password" },
];

export default function Settings() {
  const { user, token, setUser } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (!user) return null;

  return (
    <AuthForm
      title="Your account"
      fields={fields}
      start={{ name: user.name }}
      button="Save"
      done="Saved."
      onSend={async (values) => {
        const data = await api("/user/update", { token, body: values });
        setUser(data.user);
      }}
    />
  );
}
