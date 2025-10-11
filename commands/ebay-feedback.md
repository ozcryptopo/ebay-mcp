---
description: Leave feedback for buyer after completed transaction
argument-hint: [item_id] [transaction_id]
---

# Leave eBay Feedback

Leave positive feedback for a buyer after successful transaction.

## Task

1. Get item ID and transaction ID from arguments `$1` and `$2`, or ask user

2. Suggest a positive feedback message, such as:
   - "Great buyer, fast payment, highly recommended! A+++"
   - "Excellent communication and quick payment. Thank you!"
   - "Smooth transaction, would gladly do business with again!"

3. Ask user if they want to use the suggested message or provide their own

4. Use eBay MCP tool `ebay_leave_feedback` with:
   - Item ID
   - Transaction ID
   - Comment text
   - Rating: Positive (default)

5. Confirm feedback was left successfully

**Note**: Only leave positive feedback. eBay's policy is to resolve issues privately before leaving neutral/negative feedback.
