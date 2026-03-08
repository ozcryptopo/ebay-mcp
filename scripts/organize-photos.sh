#!/usr/bin/env bash
# Photo Organization Script for eBay Listing Workflow
# Organizes photos from iCloud inbox into product-specific folders

set -euo pipefail

# Configuration
ICLOUD_EBAY="${EBAY_PHOTOS_DIR:-$HOME/Library/Mobile Documents/com~apple~CloudDocs/eBay}"
INBOX_DIR="$ICLOUD_EBAY/inbox"
ORGANIZED_DIR="$ICLOUD_EBAY/organized"
LOG_FILE="$HOME/Library/Logs/ebay-photo-organizer.log"
MIN_PHOTOS=4
TIME_GAP_MINUTES=5
CONVERT_QUALITY=85  # JPEG quality for conversion (1-100)

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG_FILE"
}

# Error handling
error() {
    echo -e "${RED}[ERROR]${NC} $*" | tee -a "$LOG_FILE"
    exit 1
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $*" | tee -a "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $*" | tee -a "$LOG_FILE"
}

warn() {
    echo -e "${YELLOW}[WARN]${NC} $*" | tee -a "$LOG_FILE"
}

# Setup directories
setup_directories() {
    log "Setting up directory structure..."

    mkdir -p "$INBOX_DIR"
    mkdir -p "$ORGANIZED_DIR"
    mkdir -p "$(dirname "$LOG_FILE")"

    success "Directories ready"
}

# Convert HEIC/TIFF to JPG for eBay compatibility
convert_image_format() {
    local input_file="$1"
    local output_file="$2"

    # Check if sips is available (macOS built-in image tool)
    if ! command -v sips &> /dev/null; then
        warn "sips command not found, skipping conversion for: $(basename "$input_file")"
        return 1
    fi

    info "Converting $(basename "$input_file") to JPG..."

    # Use sips to convert to JPEG with quality setting
    if sips -s format jpeg -s formatOptions "$CONVERT_QUALITY" "$input_file" --out "$output_file" > /dev/null 2>&1; then
        success "Converted: $(basename "$output_file")"
        return 0
    else
        warn "Failed to convert: $(basename "$input_file")"
        return 1
    fi
}

# Process and convert photos in inbox
process_inbox_photos() {
    local converted_count=0

    # Find all HEIC and TIFF files
    shopt -s nullglob
    local heic_files=("$INBOX_DIR"/*.heic "$INBOX_DIR"/*.HEIC)
    local tiff_files=("$INBOX_DIR"/*.tiff "$INBOX_DIR"/*.TIFF "$INBOX_DIR"/*.tif "$INBOX_DIR"/*.TIF)
    shopt -u nullglob

    # Process HEIC files
    for file in "${heic_files[@]+"${heic_files[@]}"}"; do
        if [ -f "$file" ]; then
            local basename=$(basename "$file" | sed 's/\.[^.]*$//')
            local output_file="$INBOX_DIR/${basename}.jpg"

            if convert_image_format "$file" "$output_file"; then
                # Remove original HEIC file after successful conversion
                rm "$file"
                ((converted_count++))
            fi
        fi
    done

    # Process TIFF files
    for file in "${tiff_files[@]+"${tiff_files[@]}"}"; do
        if [ -f "$file" ]; then
            local basename=$(basename "$file" | sed 's/\.[^.]*$//')
            local output_file="$INBOX_DIR/${basename}.jpg"

            if convert_image_format "$file" "$output_file"; then
                # Remove original TIFF file after successful conversion
                rm "$file"
                ((converted_count++))
            fi
        fi
    done

    if [ $converted_count -gt 0 ]; then
        success "Converted $converted_count image(s) to JPG format"
    fi
}

# Group photos by time gap
group_photos_by_time() {
    local photos=("$@")
    local groups=()
    local current_group=()
    local last_time=0

    for photo in "${photos[@]}"; do
        # Get file modification time
        local file_time=$(stat -f %m "$photo" 2>/dev/null || echo 0)

        # If time gap is > TIME_GAP_MINUTES, start new group
        if [ "$last_time" -gt 0 ]; then
            local gap=$(( (file_time - last_time) / 60 ))
            if [ "$gap" -gt "$TIME_GAP_MINUTES" ]; then
                if [ ${#current_group[@]} -ge "$MIN_PHOTOS" ]; then
                    # Save current group
                    printf '%s\n' "${current_group[@]}" >> /tmp/photo_groups_$$
                    echo "---" >> /tmp/photo_groups_$$
                fi
                current_group=()
            fi
        fi

        current_group+=("$photo")
        last_time=$file_time
    done

    # Save last group
    if [ ${#current_group[@]} -ge "$MIN_PHOTOS" ]; then
        printf '%s\n' "${current_group[@]}" >> /tmp/photo_groups_$$
    fi
}

# Analyze photos using Claude Code MCP
analyze_product() {
    local first_photo="$1"
    local photo_count="$2"

    info "Analyzing product from: $(basename "$first_photo")"

    # Create a temporary prompt for Claude
    local prompt="Analyze this product photo and provide:
1. Brand name
2. Product model/name
3. Colorway/variant (if applicable)
4. Estimated size (if visible in photo)
5. Suggested folder name in format: brand-model-colorway-size

Respond ONLY with JSON format:
{
  \"brand\": \"Nike\",
  \"model\": \"Air Jordan 1 High OG\",
  \"colorway\": \"Chicago\",
  \"size\": \"10\",
  \"folder_name\": \"nike-air-jordan-1-chicago-size-10\",
  \"confidence\": \"high\"
}"

    # Use Claude Code to analyze (this will be called via MCP in actual implementation)
    # For now, create a placeholder response

    # Try to extract basic info from filename or use intelligent defaults
    local base_name=$(basename "$first_photo" | sed 's/\.[^.]*$//' | tr '[:upper:]' '[:lower:]')

    # Generate folder name with timestamp to avoid conflicts
    local timestamp=$(date +%Y%m%d-%H%M%S)
    local folder_name="item-${timestamp}"

    # TODO: Replace with actual Claude API call
    # For now, return basic structure
    echo "{\"folder_name\":\"$folder_name\",\"confidence\":\"low\",\"photo_count\":$photo_count}"
}

# Create organized folder with metadata
create_organized_folder() {
    local folder_name="$1"
    local photos=("${@:2}")

    local target_dir="$ORGANIZED_DIR/$folder_name"

    # Create folder
    mkdir -p "$target_dir"

    info "Moving ${#photos[@]} photos to $folder_name..."

    # Move photos
    local moved_count=0
    for photo in "${photos[@]}"; do
        if [ -f "$photo" ]; then
            mv "$photo" "$target_dir/"
            ((moved_count++))
        fi
    done

    # Create metadata file
    local metadata_file="$target_dir/metadata.json"
    cat > "$metadata_file" <<EOF
{
  "folder_name": "$folder_name",
  "photos": {
    "count": $moved_count,
    "organized_date": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  },
  "listing_status": "ready",
  "notes": "Organized automatically from inbox"
}
EOF

    success "Organized: $folder_name ($moved_count photos)"

    # Send notification
    send_notification "$folder_name" "$moved_count"

    echo "$target_dir"
}

# Send macOS notification
send_notification() {
    local folder_name="$1"
    local photo_count="$2"

    osascript -e "display notification \"$photo_count photos organized\" with title \"eBay Photo Organizer\" subtitle \"$folder_name\"" 2>/dev/null || true
}

# Main organization logic
organize_photos() {
    log "Starting photo organization..."

    # First, convert any HEIC/TIFF files to JPG
    process_inbox_photos

    # Check if inbox has photos
    shopt -s nullglob
    local photo_files=("$INBOX_DIR"/*.jpg "$INBOX_DIR"/*.jpeg "$INBOX_DIR"/*.png "$INBOX_DIR"/*.JPG "$INBOX_DIR"/*.JPEG "$INBOX_DIR"/*.PNG)
    shopt -u nullglob

    # Filter out glob pattern if no files found
    local actual_photos=()
    for file in "${photo_files[@]}"; do
        if [ -f "$file" ]; then
            actual_photos+=("$file")
        fi
    done

    if [ ${#actual_photos[@]} -eq 0 ]; then
        info "No photos found in inbox"
        return 0
    fi

    info "Found ${#actual_photos[@]} photos in inbox"

    # Sort photos by time
    IFS=$'\n' sorted_photos=($(ls -1t "${actual_photos[@]}" 2>/dev/null))
    unset IFS

    # Group photos by time gaps
    rm -f /tmp/photo_groups_$$
    group_photos_by_time "${sorted_photos[@]}"

    # Process each group
    if [ -f /tmp/photo_groups_$$ ]; then
        local group_num=0
        local current_group=()

        while IFS= read -r line; do
            if [ "$line" = "---" ]; then
                if [ ${#current_group[@]} -gt 0 ]; then
                    ((group_num++))
                    info "Processing group $group_num with ${#current_group[@]} photos"

                    # Analyze first photo
                    local analysis=$(analyze_product "${current_group[0]}" "${#current_group[@]}")
                    local folder_name=$(echo "$analysis" | jq -r '.folder_name' 2>/dev/null || echo "item-$(date +%Y%m%d-%H%M%S)")

                    # Create organized folder
                    create_organized_folder "$folder_name" "${current_group[@]}"

                    current_group=()
                fi
            else
                current_group+=("$line")
            fi
        done < /tmp/photo_groups_$$

        # Process last group
        if [ ${#current_group[@]} -gt 0 ]; then
            ((group_num++))
            info "Processing group $group_num with ${#current_group[@]} photos"

            local analysis=$(analyze_product "${current_group[0]}" "${#current_group[@]}")
            local folder_name=$(echo "$analysis" | jq -r '.folder_name' 2>/dev/null || echo "item-$(date +%Y%m%d-%H%M%S)")

            create_organized_folder "$folder_name" "${current_group[@]}"
        fi

        rm -f /tmp/photo_groups_$$
        success "Organized $group_num group(s)"
    else
        # Single group - all photos together
        info "Processing single group with ${#sorted_photos[@]} photos"

        local analysis=$(analyze_product "${sorted_photos[0]}" "${#sorted_photos[@]}")
        local folder_name=$(echo "$analysis" | jq -r '.folder_name' 2>/dev/null || echo "item-$(date +%Y%m%d-%H%M%S)")

        create_organized_folder "$folder_name" "${sorted_photos[@]}"
    fi

    log "Organization complete"
}

# Cleanup old logs
cleanup_logs() {
    if [ -f "$LOG_FILE" ]; then
        # Keep only last 1000 lines
        tail -n 1000 "$LOG_FILE" > "${LOG_FILE}.tmp"
        mv "${LOG_FILE}.tmp" "$LOG_FILE"
    fi
}

# Main execution
main() {
    log "=== eBay Photo Organizer Started ==="

    # Setup
    setup_directories

    # Organize photos
    organize_photos

    # Cleanup
    cleanup_logs

    log "=== eBay Photo Organizer Finished ==="
}

# Run if executed directly
if [ "${BASH_SOURCE[0]}" = "$0" ]; then
    main "$@"
fi
