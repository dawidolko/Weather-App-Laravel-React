/* Signing in, outside the demo only. */
import { Link, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { useAuth } from "../Context/AuthContext";

const fields = [
  { name: "email", label: "Email", type: "email", autoComplete: "email", required: true },
  { name: "password", label: "Password", type: "password", autoComplete: "current-password", required: true },
];

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  return (
    <AuthForm
      title="Sign in"
      fields={fields}
      button="Sign in"
      onSend={async (values) => {
        await signIn("/login", values);
        navigate("/my-cities");
      }}>
      <p>
        No account yet? <Link to="/register">Create one</Link>
      </p>
    </AuthForm>
  );
}
