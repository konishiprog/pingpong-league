'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize.query(`UPDATE "Players" SET "code" = ("sortOrder" + 1)::text`);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.sequelize.query(`UPDATE "Players" SET "code" = chr(65 + "sortOrder")`);
    },
};
