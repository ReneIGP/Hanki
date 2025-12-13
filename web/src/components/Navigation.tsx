import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Menubar, MenubarMenu } from "@/components/ui/menubar";
import { NavLink } from "react-router-dom";

export function Navigation() {
    const { isAuthenticated, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    return (
        <>
            {isAuthenticated && (
                <div className="w-full flex items-center justify-center p-8 font-semibold">
                    <Menubar className="h-fit text-large">
                        <MenubarMenu>
                            <div className="border-r p-1 hover:bg-accent rounded-md">
                                <Link to="/">Home</Link>
                            </div>
                            <div className="border-r p-1 hover:bg-accent rounded-md">
                                <Link to="/learn">Start learning</Link>
                            </div>
                            <div className="hover:bg-accent p-1 rounded-md cursor-pointer">
                                <p onClick={handleLogout}>Logout</p>
                            </div>
                        </MenubarMenu>
                    </Menubar>
                </div>
            )}
        </>
    );
}
