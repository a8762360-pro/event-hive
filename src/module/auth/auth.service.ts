import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { jwt_helpers } from "../../utils/jwt_helpers";
import { password_helpars } from "../../utils/password_helper";
import type { IUser } from "./auth.intarface";

const register = async (payLoad: IUser) => {
    const { name, email, password, role } = payLoad;

    const hash_password = await password_helpars.hash_password(password);

    const result = await pool.query(`
        INSERT INTO users(
        name, email, password, role)
        VALUES($1,$2, $3, $4) RETURNING name,email,role`,
        [ name, email, hash_password, role ]);

    return result.rows[ 0 ];
}


const login = async (email: string, password: string) => {
    const if_user_exists = await pool.query(`
        SELECT * FROM users WHERE email=$1`, [ email ]);

    const user = if_user_exists.rows[ 0 ]

    

    if (!user || !password_helpars.compare_password(password, user.password)) {
        throw new AppError("user not found");
    }
    delete user.password;
    delete user.updated_at;
    delete user.created_at;

    const token = await jwt_helpers.genarate_token(user)
    return { user, token }
}

export const auth_services = {
    register, login
}