import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../Context/AuthContext";
import AuthForm from "../../components/AuthForm";

const fields = [
  { name: "name", label: "Full Name", type: "text", autoComplete: "name", required: true },
  { name: "email", label: "Email", type: "email", autoComplete: "email", required: true },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password", minLength: 6, required: true },
  { name: "password_confirmation", label: "Confirm Password", type: "password", autoComplete: "new-password", required: true },
];

export default function Register() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  return (
    <AuthForm
      page="Register"
      title="Create an account"
      fields={fields}
      button="Register"
      done="Registered successfully!"
      onSend={async (values) => {
        await signIn("/register", values);
        navigate("/");
      }}>
      <p className="auth-footer">
        Already have an account?{" "}
        <Link to="/login" className="auth-link">
          Login here
        </Link>
      </p>
    </AuthForm>
  );
}
