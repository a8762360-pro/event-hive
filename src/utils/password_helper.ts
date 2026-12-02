import bcrypt from "bcrypt";

const hash_password = async (password: string) => {
    const hash_pass = await bcrypt.hash(password, 10);
    return hash_pass;
};

const compare_password = async (plain_password: string, hash_password: string) => {
    return await bcrypt.compare(plain_password, hash_password);
};

export const password_helpars = {
    hash_password,
    compare_password,
};