/**
 * Fraud Analysis Helper
 * Calculates risk scores and identifies fraud patterns for eBay buyers
 */

export interface BuyerInfo {
  username: string;
  accountAgeDays?: number;
  feedbackScore?: number;
  positiveFeedback?: number;
  neutralFeedback?: number;
  negativeFeedback?: number;
  feedbackPercentage?: number;
  recentNegativeFeedback?: number;
  unpaidItemStrikes?: number;
  shippingCountry?: string;
  isVerified?: boolean;
}

export interface FraudRiskResult {
  riskScore: number;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  redFlags: string[];
  recommendation: string;
  reasoning: string;
  actionItems: string[];
}

export class FraudAnalyzer {
  // Risk weights (must sum to 100)
  private static readonly WEIGHTS = {
    accountAge: 30,
    feedbackScore: 25,
    feedbackPercentage: 20,
    recentNegative: 15,
    geographic: 10,
  };

  // High-risk countries (configurable)
  private static readonly HIGH_RISK_COUNTRIES = [
    'NG', // Nigeria
    'GH', // Ghana
    'RO', // Romania
    'PK', // Pakistan
    'ID', // Indonesia
    'MY', // Malaysia
  ];

  /**
   * Calculate fraud risk score (0-100, higher = more risk)
   */
  static calculateRiskScore(buyer: BuyerInfo): FraudRiskResult {
    let totalScore = 0;
    const redFlags: string[] = [];

    // 1. Account Age Risk (30 points max)
    const accountAgeScore = this.calculateAccountAgeRisk(buyer.accountAgeDays);
    totalScore += accountAgeScore;
    if (buyer.accountAgeDays !== undefined && buyer.accountAgeDays < 30) {
      redFlags.push(`New account (${buyer.accountAgeDays} days old)`);
    }

    // 2. Feedback Score Risk (25 points max)
    const feedbackScore = this.calculateFeedbackScoreRisk(buyer.feedbackScore);
    totalScore += feedbackScore;
    if (buyer.feedbackScore !== undefined && buyer.feedbackScore < 5) {
      redFlags.push(`Very low feedback (${buyer.feedbackScore})`);
    }

    // 3. Feedback Percentage Risk (20 points max)
    const percentageScore = this.calculateFeedbackPercentageRisk(
      buyer.feedbackPercentage,
      buyer.feedbackScore
    );
    totalScore += percentageScore;
    if (buyer.feedbackPercentage !== undefined && buyer.feedbackPercentage < 95) {
      redFlags.push(`Low feedback percentage (${buyer.feedbackPercentage}%)`);
    }

    // 4. Recent Negative Feedback Risk (15 points max)
    const recentNegativeScore = this.calculateRecentNegativeRisk(buyer.recentNegativeFeedback);
    totalScore += recentNegativeScore;
    if (buyer.recentNegativeFeedback && buyer.recentNegativeFeedback > 0) {
      redFlags.push(`${buyer.recentNegativeFeedback} recent negative feedback`);
    }

    // 5. Geographic Risk (10 points max)
    const geoScore = this.calculateGeographicRisk(buyer.shippingCountry);
    totalScore += geoScore;
    if (buyer.shippingCountry && this.isHighRiskCountry(buyer.shippingCountry)) {
      redFlags.push(`High-risk country: ${buyer.shippingCountry}`);
    }

    // Additional red flags
    if (buyer.unpaidItemStrikes && buyer.unpaidItemStrikes > 0) {
      redFlags.push(`${buyer.unpaidItemStrikes} unpaid item strike(s)`);
      totalScore += 10; // Extra penalty
    }

    if (buyer.negativeFeedback && buyer.negativeFeedback > 0) {
      redFlags.push(`${buyer.negativeFeedback} total negative feedback`);
    }

    // Cap at 100
    totalScore = Math.min(totalScore, 100);

    // Determine risk level
    const riskLevel = this.getRiskLevel(totalScore);

    // Generate recommendation
    const recommendation = this.getRecommendation(totalScore, redFlags);

    // Generate reasoning
    const reasoning = this.getReasoning(totalScore, redFlags, buyer);

    // Generate action items
    const actionItems = this.getActionItems(totalScore);

    return {
      riskScore: Math.round(totalScore),
      riskLevel,
      redFlags,
      recommendation,
      reasoning,
      actionItems,
    };
  }

  /**
   * Calculate account age risk (0-30 points)
   */
  private static calculateAccountAgeRisk(ageDays?: number): number {
    if (ageDays === undefined) return 0;

    if (ageDays < 7) return 30;
    if (ageDays < 30) return 20;
    if (ageDays < 90) return 10;
    return 0;
  }

  /**
   * Calculate feedback score risk (0-25 points)
   */
  private static calculateFeedbackScoreRisk(score?: number): number {
    if (score === undefined) return 0;

    if (score === 0) return 25;
    if (score <= 5) return 15;
    if (score <= 25) return 5;
    return 0;
  }

  /**
   * Calculate feedback percentage risk (0-20 points)
   */
  private static calculateFeedbackPercentageRisk(
    percentage?: number,
    totalFeedback?: number
  ): number {
    if (percentage === undefined) return 0;

    // If 100% but very few transactions, still risky
    if (percentage === 100 && totalFeedback !== undefined && totalFeedback < 10) {
      return 10;
    }

    if (percentage < 95) return 20;
    if (percentage < 97) return 10;
    if (percentage < 99) return 5;
    return 0;
  }

  /**
   * Calculate recent negative feedback risk (0-15 points)
   */
  private static calculateRecentNegativeRisk(recentNegative?: number): number {
    if (recentNegative === undefined) return 0;

    if (recentNegative >= 3) return 15;
    if (recentNegative >= 2) return 10;
    if (recentNegative >= 1) return 5;
    return 0;
  }

  /**
   * Calculate geographic risk (0-10 points)
   */
  private static calculateGeographicRisk(country?: string): number {
    if (!country) return 0;

    // High-risk countries
    if (this.isHighRiskCountry(country)) return 10;

    // International but standard risk
    if (country !== 'US') return 5;

    return 0;
  }

  /**
   * Check if country is high-risk
   */
  private static isHighRiskCountry(country: string): boolean {
    return this.HIGH_RISK_COUNTRIES.includes(country.toUpperCase());
  }

  /**
   * Determine risk level from score
   */
  private static getRiskLevel(score: number): 'Low' | 'Medium' | 'High' | 'Critical' {
    if (score >= 76) return 'Critical';
    if (score >= 51) return 'High';
    if (score >= 26) return 'Medium';
    return 'Low';
  }

  /**
   * Generate recommendation based on risk
   */
  private static getRecommendation(score: number, redFlags: string[]): string {
    if (score >= 76) {
      return '🚫 CANCEL TRANSACTION - Critical fraud risk detected';
    }
    if (score >= 51) {
      return '🚨 REQUIRE IMMEDIATE PAYMENT - High fraud risk';
    }
    if (score >= 26) {
      return '⚠️ PROCEED WITH CAUTION - Monitor closely';
    }
    return '✅ PROCEED NORMALLY - Low risk buyer';
  }

  /**
   * Generate detailed reasoning
   */
  private static getReasoning(score: number, redFlags: string[], buyer: BuyerInfo): string {
    if (score >= 76) {
      return (
        'This buyer shows multiple high-risk indicators that strongly suggest ' +
        'potential fraud or non-payment. The combination of ' +
        redFlags.join(', ') +
        ' creates an unacceptable risk level. Canceling this transaction ' +
        'is strongly recommended to protect yourself from loss.'
      );
    }

    if (score >= 51) {
      return (
        'This buyer has significant risk factors including ' +
        redFlags.join(', ') +
        '. While not necessarily fraudulent, there is elevated risk of non-payment ' +
        'or problematic transaction. Requiring immediate payment is recommended.'
      );
    }

    if (score >= 26) {
      return (
        'This buyer shows some risk factors (' +
        redFlags.join(', ') +
        ') that warrant caution. Monitor the transaction closely and consider ' +
        'using tracking and signature confirmation.'
      );
    }

    return (
      'This buyer appears to be a legitimate, established eBay member with ' +
      'good transaction history. Standard transaction procedures should be sufficient.'
    );
  }

  /**
   * Generate action items based on risk
   */
  private static getActionItems(score: number): string[] {
    if (score >= 76) {
      return [
        'Cancel the transaction immediately',
        'Send cancellation notice to buyer',
        'File "Buyer didn\'t pay" if necessary',
        'Block buyer from future purchases',
        'Report to eBay if fraud is suspected',
        'Relist the item',
      ];
    }

    if (score >= 51) {
      return [
        'Require immediate payment',
        'Do not ship until payment clears (3-5 days)',
        'Use signature confirmation',
        'Purchase shipping insurance',
        'Send payment reminder if not received in 24h',
        'Document all communications',
      ];
    }

    if (score >= 26) {
      return [
        'Send friendly payment reminder',
        'Use tracking number',
        'Consider signature confirmation for high-value items',
        'Monitor payment status',
        'Keep detailed records',
      ];
    }

    return [
      'Proceed with standard shipping',
      'Normal payment terms apply',
      'Ship within your handling time',
      'Leave feedback after delivery',
    ];
  }

  /**
   * Format fraud analysis report
   */
  static formatReport(buyer: BuyerInfo, result: FraudRiskResult): string {
    const report = `
=== FRAUD ANALYSIS REPORT ===

Buyer: ${buyer.username}
Date: ${new Date().toISOString().split('T')[0]}

RISK SCORE: ${result.riskScore}/100 (${result.riskLevel.toUpperCase()} RISK)

🔍 ACCOUNT DETAILS:
${buyer.accountAgeDays !== undefined ? `- Account Age: ${buyer.accountAgeDays} days` : ''}
${buyer.feedbackScore !== undefined ? `- Feedback Score: ${buyer.feedbackScore}` : ''}
${buyer.feedbackPercentage !== undefined ? `- Feedback Percentage: ${buyer.feedbackPercentage}%` : ''}
${buyer.positiveFeedback !== undefined ? `- Positive: ${buyer.positiveFeedback}` : ''}
${buyer.neutralFeedback !== undefined ? `- Neutral: ${buyer.neutralFeedback}` : ''}
${buyer.negativeFeedback !== undefined ? `- Negative: ${buyer.negativeFeedback}` : ''}
${buyer.shippingCountry ? `- Location: ${buyer.shippingCountry}` : ''}
${buyer.unpaidItemStrikes !== undefined ? `- Unpaid Item Strikes: ${buyer.unpaidItemStrikes}` : ''}

${result.redFlags.length > 0 ? '⚠️ RED FLAGS:\n' + result.redFlags.map((f) => `  - ${f}`).join('\n') : '✅ No major red flags detected'}

💡 RECOMMENDATION:
${result.recommendation}

REASONING:
${result.reasoning}

📋 SUGGESTED ACTIONS:
${result.actionItems.map((item, i) => `${i + 1}. ${item}`).join('\n')}

=== END REPORT ===
    `.trim();

    return report;
  }
}
