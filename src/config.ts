import fs from "fs";
import os from "os";
import path from "path";


type Config = {
	dbUrl: string;
	currentUserName: string;
}


function getFileConfigPath(): string {
	return path.join(os.homedir(), ".gatorconfig.json");
}

function writeConfig(cfg: Config): void {
	const configPath = getFileConfigPath();
	const rawConfig = {
		db_url: cfg.dbUrl,
		current_user_name: cfg.currentUserName
	};
	const data = JSON.stringify(rawConfig);

	fs.writeFileSync(configPath, data, { encoding: 'utf-8' });
}

function validateConfig(rawConfig: any): Config {
	if (!rawConfig || typeof rawConfig !== "object") {
		throw new Error("Config must be an object");
	}
	if (!rawConfig.db_url || typeof rawConfig.db_url !== "string") {
		throw new Error("db_url is required in config file");
	}
	if (
		rawConfig.current_user_name !== undefined &&
		typeof rawConfig.current_user_name !== "string"
	) {
		throw new Error("current_user_name must be a string");
	}

	return {
		dbUrl: rawConfig.db_url,
		currentUserName: rawConfig.current_user_name ?? "",
	};
}


export function setUser(userName: string): void {
	const config = readConfig();
	config.currentUserName = userName;
	writeConfig(config);
}


export const readConfig = (): Config => {
	const configPath = getFileConfigPath();
	const data = fs.readFileSync(configPath, {encoding: "utf-8"});
	const rawConfig = JSON.parse(data);
	return validateConfig(rawConfig);
}