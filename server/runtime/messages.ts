import { MIN_PLAYER_COUNT, MIN_TABLE_COUNT, SET_COUNTS } from '../constants';

export const MESSAGES = {
    projectNotFound: 'プロジェクトが見つかりません',
    projectNameRequired: 'プロジェクト名を入力してください',
    projectNameDuplicated: '同じ名前のプロジェクトがすでにあります',
    playerNotFound: '選手が見つかりません',
    matchNotFound: '試合が見つかりません',
    invalidMatchStatus: '試合の状態が正しくありません',
    scoreRequiredToFinish: 'スコアを入力してから試合終了にしてください',
    previousMatchNotFinished: '前の試合が終わってから試合中にしてください',
    tableInUse: 'この台では別の試合が試合中です',
    settingRequired: '先に試合の設定を保存してください',
    playerNameRequired: '選手の名前を入力してください',
    partnerNameRequired: 'ペアの名前を入力してください',
    invalidMatchType: '種目はシングルスかダブルスから選んでください',
    matchTypeLocked: '選手が登録されている間は種目を変更できません',
    invalidTableCount: `台数は${MIN_TABLE_COUNT}以上の整数で入力してください`,
    invalidSetCount: `セット数は${SET_COUNTS.join('か')}から選んでください`,
    tooFewPlayers: `選手は${MIN_PLAYER_COUNT}人以上必要です`,
    tooFewTables: `台数は${MIN_TABLE_COUNT}以上にしてください`,
    invalidScore: (validScores: string[]) => `スコアは ${validScores.join('、')} のいずれかで入力してください`,
    serverError: 'サーバーでエラーが発生しました',
};
