from werkzeug.security import generate_password_hash
print(generate_password_hash('admin123@123', method='pbkdf2:sha256'))