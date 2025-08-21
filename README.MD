

Database Schema
The application uses a relational database schema to manage users, stores, roles, and ratings.

tbl_users
Stores information about all registered users.

Column	Type	Constraints	Description
id	INT	PRIMARY KEY, AUTO_INCREMENT	Unique identifier for the user.
name	VARCHAR(60)	NOT NULL	User's full name.
email	VARCHAR(255)	NOT NULL, UNIQUE	User's email address for login.
password	VARCHAR(255)	NOT NULL	Hashed password for security.
address	VARCHAR(400)		User's physical address.
created_at	TIMESTAMP	DEFAULT CURRENT_TIMESTAMP	Timestamp of account creation.

Export to Sheets
tbl_stores
Stores information about all registered stores.

Column	Type	Constraints	Description
id	INT	PRIMARY KEY, AUTO_INCREMENT	Unique identifier for the store.
name	VARCHAR(255)	NOT NULL	The name of the store.
address	VARCHAR(400)	NOT NULL	The physical address of the store.
email	VARCHAR(255)		Contact email for the store.
owner_id	INT	FOREIGN KEY (tbl_users)	The ID of the user who owns the store.
created_at	TIMESTAMP	DEFAULT CURRENT_TIMESTAMP	Timestamp of when the store was added.

Export to Sheets
tbl_roles
Defines the different user roles available in the system.

Column	Type	Constraints	Description
id	INT	PRIMARY KEY, AUTO_INCREMENT	Unique identifier for the role.
role_name	VARCHAR(50)	NOT NULL, UNIQUE	The name of the role (e.g., 'Normal User').

Export to Sheets
tbl_user_roles
A junction table to link users to their roles (supports many-to-many relationships).

Column	Type	Constraints	Description
user_id	INT	FOREIGN KEY (tbl_users)	The ID of the user.
role_id	INT	FOREIGN KEY (tbl_roles)	The ID of the role.

Export to Sheets
tbl_ratings
Stores all the ratings submitted by users for stores.

Column	Type	Constraints	Description
id	INT	PRIMARY KEY, AUTO_INCREMENT	Unique identifier for the rating.
user_id	INT	FOREIGN KEY (tbl_users)	The ID of the user who submitted the rating.
store_id	INT	FOREIGN KEY (tbl_stores)	The ID of the store being rated.
rating	INT	NOT NULL	The rating value (1-5).
created_at	TIMESTAMP	DEFAULT CURRENT_TIMESTAMP	Timestamp of when the rating was first submitted.
updated_at	TIMESTAMP	DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP	Timestamp of the last rating update.
