import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, ICON_PALETTE } from '../design/theme';
import { formatNumber } from '../domain/game';
import { PixelIcon } from '../components/PixelSprite';
import { PixelButton, PixelCard, PixelProgressBar, SectionTitle } from '../components/PixelUI';

function RewardChip({ icon, value, color }) {
  return (
    <View style={styles.rewardChip}>
      <PixelIcon name={icon} size={2} color={color} style={{ marginRight: 5 }} />
      <Text style={[styles.rewardText, { color: COLORS[color === 'amber' ? 'amber' : color === 'cyan' ? 'cyan' : 'ink'] }]}>
        +{value}
      </Text>
    </View>
  );
}

function QuestCard({ quest, onClaim }) {
  const accent = quest.claimed ? COLORS.muted : quest.claimable ? COLORS.amber : quest.complete ? COLORS.lime : COLORS.cyan;
  const cardTone = quest.claimable ? 'amber' : 'panel';
  return (
    <PixelCard style={styles.questCard} contentStyle={styles.questFace} tone={cardTone}>
      <View style={styles.questTop}>
        <View style={[styles.questIconBox, { backgroundColor: quest.claimable ? COLORS.amber : COLORS.panelDeep }]}>
          <PixelIcon
            name={quest.icon}
            size={3}
            palette={quest.claimable ? ICON_PALETTE.ink : ICON_PALETTE.cyan}
          />
        </View>
        <View style={styles.questCopy}>
          <View style={styles.questTitleRow}>
            <Text style={[styles.questTitle, quest.claimed && { color: COLORS.muted }]}>{quest.title.toUpperCase()}</Text>
            {quest.claimable ? (
              <View style={styles.readyTag}>
                <Text style={styles.readyTagText}>READY!</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.questDesc}>{quest.desc}</Text>
        </View>
      </View>

      <View style={styles.questProgressRow}>
        <PixelProgressBar
          progress={quest.claimed ? 1 : quest.progress}
          segments={14}
          color={quest.claimed ? COLORS.muted : quest.complete ? COLORS.lime : COLORS.cyan}
          height={9}
          style={styles.questBar}
        />
        <Text style={styles.questLabel}>{quest.label}</Text>
      </View>

      <View style={styles.questBottom}>
        <View style={styles.rewards}>
          <RewardChip icon="star" value={`${quest.reward.xp} XP`} color="cyan" />
          <RewardChip icon="coin" value={quest.reward.coins} color="amber" />
        </View>
        {quest.claimed ? (
          <View style={styles.claimedTag}>
            <PixelIcon name="check" size={2} color="lime" style={{ marginRight: 6 }} />
            <Text style={styles.claimedText}>CLAIMED</Text>
          </View>
        ) : quest.claimable ? (
          <PixelButton
            label="CLAIM"
            tone="lime"
            size="sm"
            compact
            onPress={() => onClaim(quest.id)}
            testID={`claim-quest-${quest.id}`}
            accessibilityLabel={`Claim ${quest.title} quest`}
          />
        ) : (
          <View style={styles.progressTag}>
            <Text style={styles.progressTagText}>IN PROGRESS</Text>
          </View>
        )}
      </View>
    </PixelCard>
  );
}

function BadgeCard({ achievement }) {
  const unlocked = achievement.unlocked;
  return (
    <PixelCard style={styles.badgeCard} contentStyle={styles.badgeFace} tone={unlocked ? 'soft' : 'deep'} shadow={Boolean(unlocked)}>
      <View style={styles.badgeTop}>
        <View style={[styles.badgeIconBox, { backgroundColor: unlocked ? COLORS.panelLight : COLORS.panel }]}>
          <PixelIcon name={achievement.icon} size={3} color={unlocked ? 'amber' : 'dim'} />
        </View>
        <View style={styles.badgeState}>
          <PixelIcon name={unlocked ? 'check' : 'lock'} size={2} color={unlocked ? 'lime' : 'dim'} />
        </View>
      </View>
      <Text style={[styles.badgeTitle, !unlocked && { color: COLORS.muted }]}>{achievement.title.toUpperCase()}</Text>
      <Text style={styles.badgeDesc}>{achievement.desc}</Text>
      <View style={styles.badgeReward}>
        <PixelIcon name="coin" size={2} color={unlocked ? 'amber' : 'dim'} style={{ marginRight: 5 }} />
        <Text style={[styles.badgeRewardText, { color: unlocked ? COLORS.amber : COLORS.dim }]}>
          +{achievement.rewardCoins} COINS
        </Text>
      </View>
    </PixelCard>
  );
}

export function QuestsScreen({ quests, achievements, onClaimQuest, claimableCount }) {
  const claimedCount = quests.filter((quest) => quest.claimed).length;
  const unlockedCount = achievements.filter((item) => item.unlocked).length;

  const badgeRows = [];
  for (let index = 0; index < achievements.length; index += 2) {
    badgeRows.push(achievements.slice(index, index + 2));
  }

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      testID="quests-screen"
    >
      <PixelCard style={styles.summaryCard} contentStyle={styles.summaryFace} tone="cyan">
        <View style={styles.flex}>
          <Text style={styles.summaryKicker}>DAILY QUESTS</Text>
          <Text style={styles.summaryTitle}>
            {claimedCount}/{quests.length} CLEARED
          </Text>
          <Text style={styles.summaryBody}>
            {claimableCount > 0
              ? `${claimableCount} reward${claimableCount > 1 ? 's' : ''} ready to claim!`
              : 'Quests reset every day at midnight.'}
          </Text>
        </View>
        <PixelIcon name="quests" size={4} color="cyan" />
      </PixelCard>

      <SectionTitle title="TODAY'S QUESTS" icon="star" />
      {quests.map((quest) => (
        <QuestCard key={quest.id} quest={quest} onClaim={onClaimQuest} />
      ))}

      <SectionTitle
        title="BADGES"
        icon="trophy"
        style={{ marginTop: 12 }}
        right={<Text style={styles.sectionCount}>{unlockedCount}/{achievements.length}</Text>}
      />
      <View style={styles.badgesWrap}>
        {badgeRows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.badgeRow}>
            {row.map((achievement) => (
              <BadgeCard key={achievement.id} achievement={achievement} />
            ))}
            {row.length === 1 ? <View style={styles.badgeSpacer} /> : null}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 26,
  },
  summaryCard: {
    marginBottom: 16,
  },
  summaryFace: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  summaryKicker: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.cyan,
    letterSpacing: 0.4,
    marginBottom: 5,
  },
  summaryTitle: {
    fontFamily: FONTS.press,
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.ink,
    marginBottom: 4,
  },
  summaryBody: {
    fontFamily: FONTS.body,
    fontSize: 19,
    lineHeight: 20,
    color: COLORS.inkSoft,
  },
  questCard: {
    marginBottom: 12,
  },
  questFace: {
    padding: 12,
  },
  questTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  questIconBox: {
    width: 44,
    height: 44,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questCopy: {
    flex: 1,
  },
  questTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 3,
  },
  questTitle: {
    fontFamily: FONTS.press,
    fontSize: 9,
    lineHeight: 15,
    color: COLORS.ink,
  },
  readyTag: {
    backgroundColor: COLORS.outline,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  readyTagText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 9,
    color: COLORS.amber,
  },
  questDesc: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 19,
    color: COLORS.muted,
  },
  questProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    marginBottom: 10,
  },
  questBar: {
    flex: 1,
  },
  questLabel: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.inkSoft,
    minWidth: 40,
    textAlign: 'right',
  },
  questBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: COLORS.panelLight,
    borderStyle: 'dashed',
  },
  rewards: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  rewardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.panelDeep,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  rewardText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
  },
  claimedTag: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  claimedText: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.lime,
  },
  progressTag: {
    borderWidth: 2,
    borderColor: COLORS.outline,
    backgroundColor: COLORS.panelDeep,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  progressTagText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 9,
    color: COLORS.muted,
  },
  sectionCount: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.amber,
  },
  badgesWrap: {
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  badgeCard: {
    flex: 1,
  },
  badgeSpacer: {
    flex: 1,
  },
  badgeFace: {
    padding: 10,
    minHeight: 148,
  },
  badgeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badgeIconBox: {
    width: 38,
    height: 38,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeState: {
    alignSelf: 'flex-start',
  },
  badgeTitle: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.ink,
    marginBottom: 5,
  },
  badgeDesc: {
    fontFamily: FONTS.body,
    fontSize: 17,
    lineHeight: 18,
    color: COLORS.muted,
    marginBottom: 8,
    flex: 1,
  },
  badgeReward: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeRewardText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
  },
});
