
const nameRegex = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

export const valid_name = (name)=> nameRegex.test(name)

export const Valid_emil = (email) => emailRegex.test(email)

export const Valid_pass = (password) => passwordRegex.test(password)


