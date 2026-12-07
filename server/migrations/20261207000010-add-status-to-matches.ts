'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('Matches', 'status', {
            type: Sequelize.STRING,
            allowNull: false,
            defaultValue: 'before',
        });
        await queryInterface.sequelize.query(
            `UPDATE "Matches" SET "status" = 'finished' WHERE "score1" IS NOT NULL AND "score2" IS NOT NULL`
        );
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeColumn('Matches', 'status');
    },
};
