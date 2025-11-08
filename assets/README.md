# Assets Directory

## Required Assets

### Logo
- **Path**: `assets/logo.png`
- **Size**: 325x274 px (or maintain this aspect ratio)
- **Format**: PNG with transparency
- **Description**: ISKOLETA app logo to be displayed on the welcome screen

You can export this from your Figma design using the API token provided.

### Arrow Icon
- **Path**: `assets/icons/arrow-right.png`
- **Size**: 24x24 px
- **Color**: White (#FFFFFF)
- **Format**: PNG with transparency
- **Description**: Right-pointing arrow icon for the "Get Started" button

## How to Add Assets

### Option 1: Export from Figma (Recommended)
Use the Figma API to export assets:

```bash
# Export logo
curl -H "X-Figma-Token: YOUR_TOKEN" \
  "https://api.figma.com/v1/images/9jGcypbun8AZ7Y1AS7Z7cE?ids=2847:4406&scale=3&format=png" \
  -o assets/logo.png

# Export arrow icon  
curl -H "X-Figma-Token: YOUR_TOKEN" \
  "https://api.figma.com/v1/images/9jGcypbun8AZ7Y1AS7Z7cE?ids=I2847:1052;40:2533&scale=3&format=png" \
  -o assets/icons/arrow-right.png
```

### Option 2: Manual Export
1. Open the Figma design
2. Select the logo/icon layer
3. Export as PNG at 3x scale
4. Place in the appropriate folder

### Option 3: Use Placeholder
For now, you can use any placeholder images with the correct dimensions to test the app.

## Existing Assets
- `icon.png` - App icon (already configured in app.json)
- `adaptive-icon.png` - Android adaptive icon (already configured)
