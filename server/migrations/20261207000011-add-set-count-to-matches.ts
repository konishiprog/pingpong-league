'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('Matches', 'setCount', {
            type: Sequelize.INTEGER,
            allowNull: true,
        });
        await queryInterface.sequelize.query(
            `UPDATE "Matches" AS m SET "setCount" = s."setCount"
             FROM "Rounds" AS r, "ProjectSettings" AS s
             WHERE m."roundId" = r."id" AND r."projectId" = s."projectId" AND m."score1" IS NOT NULL`
        );
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeColumn('Matches', 'setCount');
    },
};
