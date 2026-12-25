/* A new account, outside the demo only. */
import { Link, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { useAuth } from "../Context/AuthContext";

const fields = [
  { name: "name", label: "Name", type: "text", autoComplete: "name", required: true },
  { name: "email", label: "Email", type: "email", autoComplete: "email", required: true },
  { name: "password", label: "Password", hint: "At least 6 characters", type: "password", autoComplete: "new-password", minLength: 6, required: true },
  { name: "password_confirmation", label: "The password again", type: "password", autoComplete: "new-password", required: true },
];

export default function Register() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  return (
    <AuthForm
      title="Create an account"
      fields={fields}
      button="Create an account"
      onSend={async (values) => {
        await signIn("/register", values);
        navigate("/my-cities");
      }}>
      <p>
        You have one already? <Link to="/login">Sign in</Link>
      </p>
    </AuthForm>
  );
}
