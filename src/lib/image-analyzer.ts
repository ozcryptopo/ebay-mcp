import type { ItemAnalysis } from '../types/ebay';

/**
 * Analyze item images using Claude's vision capabilities
 * This is a helper that formats prompts for image analysis
 */
export class ImageAnalyzer {
  /**
   * Generate analysis prompt for clothing items
   */
  static getClothingAnalysisPrompt(): string {
    return `Analyze these clothing item images and extract the following information:

1. **Brand & Model**: Identify the brand and specific model/style name
2. **Category**: Type of clothing (e.g., sneakers, jacket, jeans, t-shirt)
3. **Size**: Any visible size labels or tags
4. **Color**: Primary and secondary colors
5. **Condition**: Based on visible wear (New with Tags, New without Tags, Pre-owned - Like New, Pre-owned - Good, etc.)
6. **Measurements**: Any visible measurements in the photos
7. **Flaws/Defects**: Any visible stains, tears, scuffs, discoloration, or damage
8. **Material**: Fabric type if visible on tags (cotton, polyester, leather, etc.)
9. **Special Features**: Unique details (limited edition, collaboration, special colorway, etc.)
10. **Authenticity indicators**: Visible tags, labels, serial numbers, or authentication marks

Based on this analysis, suggest:
- An SEO-optimized eBay title (80 chars max)
- A detailed description for the listing
- Relevant keywords for search visibility
- Item Specifics (aspects) as key-value pairs

Format your response as JSON matching the ItemAnalysis type.`;
  }

  /**
   * Generate analysis prompt for sneakers specifically
   */
  static getSneakerAnalysisPrompt(): string {
    return `Analyze these sneaker images and provide detailed information:

1. **Brand & Model**: Identify brand (Nike, Jordan, Adidas, etc.) and exact model name
2. **Colorway**: Official colorway name if recognizable (e.g., "Chicago", "Bred", "Triple White")
3. **Size**: Visible size on tag or box
4. **Release Year**: If identifiable from style or tags
5. **Condition**:
   - Check outsole for wear
   - Check midsole for yellowing or cracking
   - Check upper for creasing, stains, or scuffs
   - Check laces, insoles, and box condition
   - Rate as: DS (Deadstock), VNDS, 9/10, 8/10, etc.
6. **Original Box**: Is the original box present and in what condition?
7. **Original Accessories**: Laces, hang tags, spare laces, etc.
8. **Flaws**: Document every visible flaw with specific location
9. **Authentication**: Any visible authenticity markers (size tags, SKU, production dates)

Suggest:
- SEO-optimized title with brand, model, colorway, size
- Detailed condition description for buyers
- Keywords including hype terms if applicable (OG, Retro, Limited, etc.)
- Complete Item Specifics

Format as JSON matching ItemAnalysis type.`;
  }

  /**
   * Parse image analysis results and structure them
   */
  static parseAnalysis(analysisText: string): ItemAnalysis {
    // This would be called after Claude analyzes the images
    // For now, return a structured format
    try {
      return JSON.parse(analysisText);
    } catch (error) {
      // Fallback if JSON parsing fails
      return {
        condition: 'Pre-owned',
        conditionDetails: analysisText,
        flaws: [],
        suggestedTitle: '',
        suggestedDescription: analysisText,
        keywords: [],
        aspects: {},
      };
    }
  }

  /**
   * Generate eBay-optimized title from analysis
   */
  static generateTitle(analysis: ItemAnalysis): string {
    const parts: string[] = [];

    if (analysis.brand) parts.push(analysis.brand);
    if (analysis.model) parts.push(analysis.model);
    if (analysis.color) parts.push(analysis.color);
    if (analysis.size) parts.push(`Size ${analysis.size}`);
    if (analysis.condition) parts.push(analysis.condition);

    const title = parts.join(' ').slice(0, 80);
    return title;
  }

  /**
   * Generate eBay listing description from analysis
   */
  static generateDescription(analysis: ItemAnalysis): string {
    let desc = '';

    // Header
    if (analysis.brand && analysis.model) {
      desc += `# ${analysis.brand} ${analysis.model}\n\n`;
    }

    // Condition
    desc += `## Condition: ${analysis.condition}\n\n`;
    if (analysis.conditionDetails) {
      desc += `${analysis.conditionDetails}\n\n`;
    }

    // Flaws
    if (analysis.flaws && analysis.flaws.length > 0) {
      desc += `## Please Note:\n`;
      analysis.flaws.forEach((flaw) => {
        desc += `- ${flaw}\n`;
      });
      desc += '\n';
    }

    // Measurements
    if (analysis.measurements) {
      desc += `## Measurements:\n`;
      Object.entries(analysis.measurements).forEach(([key, value]) => {
        desc += `- ${key}: ${value}\n`;
      });
      desc += '\n';
    }

    // Footer
    desc += `## Shipping:\n`;
    desc += `- Free USPS Ground Shipping\n`;
    desc += `- Ships within 1 business day\n`;
    desc += `- Item ships from a smoke-free, pet-free home\n\n`;

    desc += `## Returns:\n`;
    desc += `- 30-day return policy\n`;
    desc += `- Buyer pays return shipping\n\n`;

    desc += `Feel free to message me with any questions! I'm happy to provide additional photos or information.\n`;

    return desc;
  }

  /**
   * Convert image file to base64 for eBay search by image API
   */
  static async imageToBase64(imagePath: string): Promise<string> {
    try {
      const file = Bun.file(imagePath);
      const buffer = await file.arrayBuffer();
      const base64 = Buffer.from(buffer).toString('base64');
      return base64;
    } catch (error) {
      throw new Error(`Failed to read image: ${error}`);
    }
  }
}
