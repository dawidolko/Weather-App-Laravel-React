import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../Context/AuthContext";
import AuthForm from "../../components/AuthForm";
import { DEMO } from "../../api";

const fields = [
  { name: "email", label: "Email", type: "email", autoComplete: "email", required: true },
  { name: "password", label: "Password", type: "password", autoComplete: "current-password", required: true },
];

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  if (DEMO) {
    return (
      <AuthForm
        page="Login"
        title="Look around as a guest"
        fields={[]}
        button="Enter the demo"
        done="Welcome!"
        onSend={async () => {
          await signIn("/demo/login");
          navigate("/my-cities");
        }}>
        <p className="auth-footer">
          No password is needed. You get an account of your own with three cities,
          and it is deleted tonight.
        </p>
      </AuthForm>
    );
  }

  return (
    <AuthForm
      page="Login"
      title="Login to your account"
      fields={fields}
      button="Login"
      done="Logged in successfully!"
      onSend={async (values) => {
        await signIn("/login", values);
        navigate("/");
      }}>
      <p className="auth-footer">
        Don&apos;t have an account?{" "}
        <Link to="/register" className="auth-link">
          Register here
        </Link>
      </p>
    </AuthForm>
  );
}
