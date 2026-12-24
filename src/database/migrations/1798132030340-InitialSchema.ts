import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1798132030340 implements MigrationInterface {
    name = 'InitialSchema1798132030340'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE \`metrics\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`cpu_usage\` decimal(5, 2) NOT NULL,
                \`ram_usage\` decimal(5, 2) NOT NULL,
                \`is_up\` tinyint NOT NULL DEFAULT 1,
                \`timestamp\` datetime(6) NOT NULL,
                \`server_id\` int NOT NULL,
                INDEX \`idx_metrics_server_timestamp\` (\`server_id\`, \`timestamp\`),
                INDEX \`idx_metrics_timestamp\` (\`timestamp\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            CREATE TABLE \`alerts\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`message\` varchar(500) NOT NULL,
                \`severity\` enum ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL,
                \`status\` enum ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED') NOT NULL DEFAULT 'ACTIVE',
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`acknowledged_at\` datetime(6) NULL,
                \`resolved_at\` datetime(6) NULL,
                \`alert_rule_id\` int NOT NULL,
                INDEX \`idx_alerts_created_at\` (\`created_at\`),
                INDEX \`idx_alerts_status_severity\` (\`status\`, \`severity\`),
                INDEX \`idx_alerts_rule_status\` (\`alert_rule_id\`, \`status\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            CREATE TABLE \`alert_rules\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`metric_type\` enum ('CPU', 'RAM', 'AVAILABILITY') NOT NULL,
                \`threshold\` float NOT NULL,
                \`severity\` enum ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'HIGH',
                \`enabled\` tinyint NOT NULL DEFAULT 1,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`server_id\` int NOT NULL,
                INDEX \`idx_alert_rules_server_metric\` (\`server_id\`, \`metric_type\`, \`enabled\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            CREATE TABLE \`servers\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`name\` varchar(150) NOT NULL,
                \`provider\` varchar(100) NOT NULL,
                \`region\` varchar(100) NOT NULL,
                \`cpu\` int UNSIGNED NOT NULL,
                \`ram\` int UNSIGNED NOT NULL,
                \`storage\` int UNSIGNED NOT NULL,
                \`ip\` varchar(45) NOT NULL,
                \`hostname\` varchar(255) NULL,
                \`public_ip\` varchar(45) NULL,
                \`private_ip\` varchar(45) NULL,
                \`ssh_port\` int UNSIGNED NOT NULL DEFAULT '22',
                \`status\` enum ('ONLINE', 'OFFLINE', 'MAINTENANCE', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
                \`connection_status\` enum ('CONNECTED', 'DISCONNECTED', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
                \`last_seen_at\` datetime(6) NULL,
                \`agent_identifier\` varchar(64) NULL,
                \`agent_token_hash\` varchar(255) NULL,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`project_id\` int NOT NULL,
                INDEX \`idx_servers_status\` (\`status\`),
                INDEX \`idx_servers_project_id\` (\`project_id\`),
                UNIQUE INDEX \`IDX_cc4ef204accd151813c4ea77ae\` (\`agent_identifier\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            CREATE TABLE \`applications\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`name\` varchar(150) NOT NULL,
                \`version\` varchar(50) NOT NULL,
                \`status\` enum ('RUNNING', 'STOPPED', 'ERROR', 'DEPLOYING') NOT NULL DEFAULT 'STOPPED',
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`server_id\` int NOT NULL,
                \`environment_id\` int NULL,
                INDEX \`idx_applications_environment_id\` (\`environment_id\`),
                INDEX \`idx_applications_server_id\` (\`server_id\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            CREATE TABLE \`environments\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`name\` varchar(100) NOT NULL,
                \`type\` enum ('DEVELOPMENT', 'STAGING', 'PRODUCTION') NOT NULL DEFAULT 'DEVELOPMENT',
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`project_id\` int NOT NULL,
                INDEX \`idx_environments_project_id\` (\`project_id\`),
                UNIQUE INDEX \`uq_environments_project_name\` (\`project_id\`, \`name\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            CREATE TABLE \`projects\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`name\` varchar(150) NOT NULL,
                \`description\` text NULL,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`team_id\` int NOT NULL,
                INDEX \`idx_projects_team_id\` (\`team_id\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            CREATE TABLE \`teams\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`name\` varchar(150) NOT NULL,
                \`description\` varchar(500) NULL,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                UNIQUE INDEX \`IDX_48c0c32e6247a2de155baeaf98\` (\`name\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            CREATE TABLE \`users\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`email\` varchar(255) NOT NULL,
                \`password\` varchar(255) NOT NULL,
                \`full_name\` varchar(150) NOT NULL,
                \`role\` enum ('ADMIN', 'DEVOPS', 'VIEWER') NOT NULL DEFAULT 'VIEWER',
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                INDEX \`idx_users_role\` (\`role\`),
                UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            CREATE TABLE \`team_members\` (
                \`team_id\` int NOT NULL,
                \`user_id\` int NOT NULL,
                INDEX \`IDX_fdad7d5768277e60c40e01cdce\` (\`team_id\`),
                INDEX \`IDX_c2bf4967c8c2a6b845dadfbf3d\` (\`user_id\`),
                PRIMARY KEY (\`team_id\`, \`user_id\`)
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);
        await queryRunner.query(`
            ALTER TABLE \`metrics\`
            ADD CONSTRAINT \`FK_e290370c49bcf6b7824788c0933\` FOREIGN KEY (\`server_id\`) REFERENCES \`servers\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`alerts\`
            ADD CONSTRAINT \`FK_4ee8a71853215378260e6b38010\` FOREIGN KEY (\`alert_rule_id\`) REFERENCES \`alert_rules\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`alert_rules\`
            ADD CONSTRAINT \`FK_5413722dc9931bdf0dce174a7d9\` FOREIGN KEY (\`server_id\`) REFERENCES \`servers\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`servers\`
            ADD CONSTRAINT \`FK_c259b61fb61a76b2fb64ed51953\` FOREIGN KEY (\`project_id\`) REFERENCES \`projects\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`applications\`
            ADD CONSTRAINT \`FK_c95e26848501a8380cb96c4b427\` FOREIGN KEY (\`server_id\`) REFERENCES \`servers\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`applications\`
            ADD CONSTRAINT \`FK_2efe044c10a90555e67171c0106\` FOREIGN KEY (\`environment_id\`) REFERENCES \`environments\`(\`id\`) ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`environments\`
            ADD CONSTRAINT \`FK_e6abd34366a5d759985d0677616\` FOREIGN KEY (\`project_id\`) REFERENCES \`projects\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`projects\`
            ADD CONSTRAINT \`FK_ce17f8b1c8016554cafa2dc8fb5\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`team_members\`
            ADD CONSTRAINT \`FK_fdad7d5768277e60c40e01cdcea\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
        `);
        await queryRunner.query(`
            ALTER TABLE \`team_members\`
            ADD CONSTRAINT \`FK_c2bf4967c8c2a6b845dadfbf3d4\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE \`team_members\` DROP FOREIGN KEY \`FK_c2bf4967c8c2a6b845dadfbf3d4\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`team_members\` DROP FOREIGN KEY \`FK_fdad7d5768277e60c40e01cdcea\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`projects\` DROP FOREIGN KEY \`FK_ce17f8b1c8016554cafa2dc8fb5\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`environments\` DROP FOREIGN KEY \`FK_e6abd34366a5d759985d0677616\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`applications\` DROP FOREIGN KEY \`FK_2efe044c10a90555e67171c0106\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`applications\` DROP FOREIGN KEY \`FK_c95e26848501a8380cb96c4b427\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`servers\` DROP FOREIGN KEY \`FK_c259b61fb61a76b2fb64ed51953\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`alert_rules\` DROP FOREIGN KEY \`FK_5413722dc9931bdf0dce174a7d9\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`alerts\` DROP FOREIGN KEY \`FK_4ee8a71853215378260e6b38010\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`metrics\` DROP FOREIGN KEY \`FK_e290370c49bcf6b7824788c0933\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_c2bf4967c8c2a6b845dadfbf3d\` ON \`team_members\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_fdad7d5768277e60c40e01cdce\` ON \`team_members\`
        `);
        await queryRunner.query(`
            DROP TABLE \`team_members\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_users_role\` ON \`users\`
        `);
        await queryRunner.query(`
            DROP TABLE \`users\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_48c0c32e6247a2de155baeaf98\` ON \`teams\`
        `);
        await queryRunner.query(`
            DROP TABLE \`teams\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_projects_team_id\` ON \`projects\`
        `);
        await queryRunner.query(`
            DROP TABLE \`projects\`
        `);
        await queryRunner.query(`
            DROP INDEX \`uq_environments_project_name\` ON \`environments\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_environments_project_id\` ON \`environments\`
        `);
        await queryRunner.query(`
            DROP TABLE \`environments\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_applications_server_id\` ON \`applications\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_applications_environment_id\` ON \`applications\`
        `);
        await queryRunner.query(`
            DROP TABLE \`applications\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_cc4ef204accd151813c4ea77ae\` ON \`servers\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_servers_project_id\` ON \`servers\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_servers_status\` ON \`servers\`
        `);
        await queryRunner.query(`
            DROP TABLE \`servers\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_alert_rules_server_metric\` ON \`alert_rules\`
        `);
        await queryRunner.query(`
            DROP TABLE \`alert_rules\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_alerts_rule_status\` ON \`alerts\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_alerts_status_severity\` ON \`alerts\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_alerts_created_at\` ON \`alerts\`
        `);
        await queryRunner.query(`
            DROP TABLE \`alerts\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_metrics_timestamp\` ON \`metrics\`
        `);
        await queryRunner.query(`
            DROP INDEX \`idx_metrics_server_timestamp\` ON \`metrics\`
        `);
        await queryRunner.query(`
            DROP TABLE \`metrics\`
        `);
    }

}
