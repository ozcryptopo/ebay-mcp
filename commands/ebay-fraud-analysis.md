---
description: Analyze buyer for fraud risk and deadbeat bidder patterns
argument-hint: [username|order_id]
---

# eBay Fraud Analysis

Analyze a buyer's account to assess fraud risk, identify deadbeat bidder patterns, and help you make informed decisions about transactions.

## Task

1. Get buyer information from argument `$1`:
   - If it's a username: analyze that user directly
   - If it's an order ID: extract buyer from order first
   - If not provided: ask user for username or order ID

2. Use eBay MCP tools to gather buyer data:
   - Get buyer account information
   - Fetch feedback history (positive, neutral, negative)
   - Get recent transaction history
   - Check account age
   - Verify shipping address if available

3. Calculate Risk Score (0-100) based on:

   **Account Age** (30% weight):
   - < 7 days: 30 points
   - 7-30 days: 20 points
   - 30-90 days: 10 points
   - 90+ days: 0 points

   **Feedback Score** (25% weight):
   - 0 feedback: 25 points
   - 1-5 feedback: 15 points
   - 6-25 feedback: 5 points
   - 26+ feedback: 0 points

   **Feedback Percentage** (20% weight):
   - < 95%: 20 points
   - 95-97%: 10 points
   - 98-99%: 5 points
   - 100% (but < 10 transactions): 10 points
   - 100% (10+ transactions): 0 points

   **Recent Negative Feedback** (15% weight):
   - Negative in last 30 days: 15 points
   - Negative in last 90 days: 10 points
   - Negative in last year: 5 points
   - No negatives: 0 points

   **Geographic Risk** (10% weight):
   - International high-risk country: 10 points
   - International standard risk: 5 points
   - Domestic: 0 points

4. Identify Red Flags:
   - ⚠️ Zero or minimal feedback (< 5)
   - ⚠️ Account age < 30 days
   - ⚠️ Negative feedback as buyer
   - ⚠️ Unpaid item cases in history
   - ⚠️ International shipping to high-risk countries
   - ⚠️ Multiple recent negative feedbacks
   - ⚠️ Suspicious bidding patterns
   - ⚠️ Private feedback settings

5. Generate Risk Assessment:
   - **Risk Score**: X/100
   - **Risk Level**: Low (0-25) | Medium (26-50) | High (51-75) | Critical (76-100)
   - **Red Flags**: List all identified issues
   - **Account Summary**: Age, feedback, history
   - **Recommendation**: Accept | Caution | Require Payment | Cancel

6. Provide Action Items:

   **For Low Risk (0-25)**:
   - ✅ Proceed normally
   - Standard shipping and payment terms

   **For Medium Risk (26-50)**:
   - ⚠️ Proceed with caution
   - Consider requiring immediate payment
   - Use tracking and signature confirmation

   **For High Risk (51-75)**:
   - 🚨 Strong recommendation for immediate payment
   - Consider insurance for high-value items
   - Monitor closely for payment
   - Be prepared to cancel if payment doesn't arrive promptly

   **For Critical Risk (76-100)**:
   - 🚫 Recommend canceling transaction
   - High likelihood of fraud or non-payment
   - Consider blocking buyer
   - If proceeding: require immediate payment, full tracking, insurance

7. Display Report Format:

```
=== FRAUD ANALYSIS REPORT ===

Buyer: [username]
Order: [order_id if applicable]
Date: [current date]

RISK SCORE: XX/100 (RISK LEVEL)

🔍 ACCOUNT DETAILS:
- Account Age: X days/months/years
- Feedback Score: X positive, X neutral, X negative
- Feedback Percentage: XX%
- As Buyer: X transactions
- Location: [City, Country]

⚠️ RED FLAGS:
[List each red flag with explanation]

📊 RISK BREAKDOWN:
- Account Age Risk: XX/30
- Feedback Score Risk: XX/25
- Feedback % Risk: XX/20
- Recent Negative Risk: XX/15
- Geographic Risk: XX/10

💡 RECOMMENDATION:
[Accept/Caution/Require Payment/Cancel]

REASONING:
[Detailed explanation of why this recommendation was made]

📋 SUGGESTED ACTIONS:
1. [Action item 1]
2. [Action item 2]
3. [Action item 3]
```

8. Ask if user wants to:
   - Proceed with transaction
   - Cancel and block buyer
   - Require immediate payment
   - Get more details about specific concerns

## Important Notes

**Fraud Prevention Guidelines**:
- This analysis is for YOUR protection as a seller
- You have the right to cancel transactions with valid reasons
- Always follow eBay's cancellation policies
- Document your reasoning
- Focus on transaction risk factors, not personal characteristics

**Valid Reasons to Cancel**:
- Buyer has zero or very low feedback
- Buyer has negative feedback history
- Buyer has unpaid item cases
- Suspicious account activity
- High-risk international location
- Unable to verify identity/address

**eBay Policies**:
- You can require immediate payment for any listing
- You can block buyers below certain feedback thresholds
- You can cancel unpaid transactions after 48 hours
- You can use Global Shipping Program for international orders
- Document all fraud concerns

**Risk Mitigation**:
- For high-value items (>$200), always require immediate payment
- Use tracking and signature confirmation
- Consider insurance for expensive items
- Block buyers who don't meet your criteria
- Trust your instincts - if something feels wrong, investigate

This tool helps you make informed decisions and avoid problematic transactions, deadbeat bidders, and potential fraud.
