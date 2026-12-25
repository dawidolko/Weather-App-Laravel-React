import { useAuth } from "../../Context/AuthContext";
import AuthForm from "../../components/AuthForm";
import { api } from "../../api";

const fields = [
  { name: "name", label: "New Name", type: "text", autoComplete: "name", required: true },
  { name: "current_password", label: "Current Password (only for a new password)", type: "password", autoComplete: "current-password" },
  { name: "password", label: "New Password", type: "password", autoComplete: "new-password", minLength: 6 },
  { name: "password_confirmation", label: "Confirm New Password", type: "password", autoComplete: "new-password" },
];

export default function Settings() {
  const { user, token, setUser } = useAuth();
  if (!user) return null;

  return (
    <AuthForm
      page="Account Settings"
      title="Update Your Profile"
      fields={fields}
      start={{ name: user.name }}
      button="Save Changes"
      done="Settings updated successfully!"
      onSend={async (values) => {
        const data = await api("/user/update", { token, body: values });
        setUser(data.user);
      }}
    />
  );
}
