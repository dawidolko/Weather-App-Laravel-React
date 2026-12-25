import "./Navbar.scss";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../../Context/AuthContext";
import useNotice from "../../hooks/useNotice";
import { api, DEMO } from "../../api";
import { GiHamburgerMenu } from "react-icons/gi";
import { AiOutlineClose } from "react-icons/ai";
import { FaUser } from "react-icons/fa";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [navBgc, setNavBgc] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { user, token, signOut } = useAuth();
  const [notice, showNotice] = useNotice();
  const navigate = useNavigate();

  const handleClick = () => {
    setIsOpen(!isOpen);
  };

  const closeNav = () => {
    setIsOpen(false);
    setDropdownOpen(false);
  };


  const handleLogout = () => {
    api("/logout", { token, body: {} }).catch(() => {});
    signOut();
    closeNav();
    showNotice("Logged out successfully!");
    navigate("/");
  };

  useEffect(() => {
    const changeBgc = () => {
      setNavBgc(window.scrollY > 10);
    };
    window.addEventListener("scroll", changeBgc);
    return () => {
      window.removeEventListener("scroll", changeBgc);
    };
  }, []);

  return (
    <>
      <nav className={navBgc ? "navbar navbar__bgc" : "navbar"}>
        <div className="navbar__container container">
          <Link to="/" className="navbar__logo">
            <p className="navbar__logo-text">WeatherApp</p>
          </Link>

          <ul
            className={
              isOpen ? "navbar__links navbar__links-active" : "navbar__links"
            }>
            <li>
              <NavLink className="navbar__link" to="/" onClick={closeNav}>
                HOME
              </NavLink>
            </li>
            <li>
              <NavLink className="navbar__link" to="/about" onClick={closeNav}>
                ABOUT
              </NavLink>
            </li>
            <li>
              <NavLink className="navbar__link" to="/faq" onClick={closeNav}>
                FAQ
              </NavLink>
            </li>
            <li>
              <NavLink className="navbar__link" to="/blog" onClick={closeNav}>
                BLOG
              </NavLink>
            </li>
            {/*
              User section
            */}
            <li className="navbar__auth">
              {user ? (
                <div
                  className="navbar__user"
                  onMouseEnter={() => setDropdownOpen(true)}
                  onMouseLeave={() => setDropdownOpen(false)}>
                  <button
                    className="navbar__user-button"
                    aria-expanded={dropdownOpen}
                    onClick={() => setDropdownOpen(true)}>
                    <FaUser className="navbar__user-icon" aria-hidden="true" />
                    <span className="navbar__welcome">Welcome, {user.name}!</span>
                  </button>
                  {dropdownOpen && (
                    <div className="navbar__dropdown">
                      <NavLink
                        to="/my-cities"
                        className="navbar__dropdown-item"
                        onClick={closeNav}>
                        My Cities List
                      </NavLink>
                      {!DEMO && (
                        <NavLink
                          className="navbar__dropdown-item"
                          to="/settings"
                          onClick={closeNav}>
                          Account Settings
                        </NavLink>
                      )}
                      <button
                        className="navbar__dropdown-item logout"
                        onClick={handleLogout}>
                        Log Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <NavLink
                  className="navbar__user-icon-link"
                  to="/login"
                  aria-label="Login"
                  onClick={closeNav}>
                  <FaUser className="navbar__user-icon" aria-hidden="true" />
                </NavLink>
              )}
            </li>
          </ul>

          <button
            className="navbar__hamburger"
            aria-label="Menu"
            aria-expanded={isOpen}
            onClick={handleClick}>
            {isOpen ? <AiOutlineClose /> : <GiHamburgerMenu />}
          </button>
        </div>
      </nav>
      {notice}
    </>
  );
};

export default Navbar;
