import apiClient from "@/cfg/api";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export function Home() {
    const [isStaff, setIsStaff] = useState<boolean>(false);

    useEffect(() => {
        apiClient
        .get("/api/users/is_staff")
        .then((resp) => {
            setIsStaff(resp.data.is_staff);
        })
        .catch((err) => console.log(err));
    }, []);

    return (
        <div>
            <h1>Home Page</h1>
            <p>Welcome to the home page!</p>
            <nav>
                <Link to="/about">Go to About</Link>
                <br />
                {isStaff && <Link to="/admin">Go to Admin Dashboard</Link>}
            </nav>
        </div>
    );
}
