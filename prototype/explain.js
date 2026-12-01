// ============================================================================
// CARD EXPLANATIONS  (GENERATED: do not edit by hand)
// ============================================================================
// Written by:  python -m card_templates.explain_export
// Source: Cards.md (purpose) and card_templates/ (phase, errors, effects, idempotent).
// Ports and settings are not repeated here: read them from CATALOG and CARD_TEMPLATES.
// Loaded after templates.js.
const EXPLAIN = {
 "Enter Text": {
  "purpose": "Lets the user type a single line of text into a labeled field.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "exceeds max length"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Enter Paragraph": {
  "purpose": "Lets the user type multiple lines of text into a labeled box.",
  "phase": "local runtime",
  "errors": [
   "required but blank",
   "too long"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Enter Number": {
  "purpose": "Lets the user type or adjust a numeric value with optional min and max.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "below minimum"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Pick Date": {
  "purpose": "Lets the user select a date from a calendar popup.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "before minimum"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Pick Time": {
  "purpose": "Lets the user select a time of day from hour and minute controls.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "invalid format"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Enter Email Address": {
  "purpose": "Lets the user type an email address into a validated field.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "invalid format"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Enter Phone Number": {
  "purpose": "Lets the user type a phone number into a formatted field.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "invalid format"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Enter Currency Amount": {
  "purpose": "Lets the user type a monetary value with currency symbol and formatting.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "below minimum"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Pick Date Range": {
  "purpose": "Lets the user choose a start date and an end date together from one calendar.",
  "phase": "local runtime",
  "errors": [
   "start required but missing",
   "end before start"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Choose From Dropdown": {
  "purpose": "Lets the user pick one option from a collapsible list.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "not in choices"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Select Multiple Options": {
  "purpose": "Lets the user check multiple items from a displayed list.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "invalid choice"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Choose One Option": {
  "purpose": "Lets the user select exactly one choice from visible radio buttons.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "not in choices"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Toggle Checkbox": {
  "purpose": "Lets the user check or uncheck a single yes or no option.",
  "phase": "local runtime",
  "errors": [
   "invalid bool"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Pick From Searchable List": {
  "purpose": "Lets the user type to narrow a long list and pick one entry.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "not in choices"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Rate With Stars": {
  "purpose": "Lets the user choose a rating by clicking one to five stars.",
  "phase": "local runtime",
  "errors": [
   "required but empty",
   "above max"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Arrange In Grid": {
  "purpose": "Displays child cards in rows and columns with equal spacing.",
  "phase": "local runtime",
  "errors": [
   "columns must be positive",
   "gap cannot be negative"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Stack In Panel": {
  "purpose": "Groups child cards vertically in a bordered section with optional title.",
  "phase": "local runtime",
  "errors": [
   "children must be a list",
   "title must be text"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Organize In Tabs": {
  "purpose": "Shows one group of cards at a time under clickable tab labels.",
  "phase": "local runtime",
  "errors": [
   "tabs must be a list",
   "tab missing label"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Split Into Columns": {
  "purpose": "Divides the space into side by side sections for child cards.",
  "phase": "local runtime",
  "errors": [
   "widths and children must match",
   "width cannot be zero"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Collapse Section": {
  "purpose": "Hides or shows child cards when the user clicks the section header.",
  "phase": "local runtime",
  "errors": [
   "title is required",
   "children must be a list"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Set App Title": {
  "purpose": "Sets the name shown at the top of the app and in the window title.",
  "phase": "local runtime",
  "errors": [
   "title is required",
   "title must be text"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Show Records Table": {
  "purpose": "Displays rows of data in sortable columns with optional pagination.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "column missing field"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "List Records": {
  "purpose": "Shows data items one per row with icon and text summary.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "title field is required"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Display Record Card": {
  "purpose": "Presents a single record's fields in labeled rows or compact layout.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "field missing name"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Show Detail View": {
  "purpose": "Displays all fields of one selected record in organized sections.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "section missing title"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Show Status Badge": {
  "purpose": "Displays a colored label indicating state like pending approved or shipped.",
  "phase": "local runtime",
  "errors": [
   "value is required",
   "invalid color"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Display Barcode From Code": {
  "purpose": "Shows a barcode image created from the product code or identifier of a record.",
  "phase": "local runtime",
  "errors": [
   "value is required",
   "invalid format"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Click Button": {
  "purpose": "Triggers an action when the user clicks the labeled button.",
  "phase": "local runtime",
  "errors": [
   "empty label"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Switch Toggle": {
  "purpose": "Lets the user turn a setting on or off with a sliding switch.",
  "phase": "local runtime",
  "errors": [
   "invalid bool text"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Adjust Slider": {
  "purpose": "Lets the user pick a value by dragging a handle along a range.",
  "phase": "local runtime",
  "errors": [
   "not a number",
   "min greater than max"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Choose File": {
  "purpose": "Lets the user browse and select a local file for upload or reading.",
  "phase": "local runtime",
  "errors": [
   "filename not text"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Confirm Action": {
  "purpose": "Asks the user to approve or cancel before proceeding with an action.",
  "phase": "local runtime",
  "errors": [
   "empty message"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Show Message Banner": {
  "purpose": "Displays a dismissible notice with success warning or error styling.",
  "phase": "local runtime",
  "errors": [
   "empty message"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Show Progress While Running": {
  "purpose": "Displays a progress bar or spinner during a long running step like importing data.",
  "phase": "local runtime",
  "errors": [
   "current exceeds total"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Convert Field Type": {
  "purpose": "Changes a field from one data type to another, such as text to number or date to text.",
  "phase": "local runtime",
  "errors": [
   "bad text to number",
   "bad text to date"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Format Currency Value": {
  "purpose": "Displays a number as currency with symbol, decimal places, and thousands separator.",
  "phase": "local runtime",
  "errors": [
   "not a number"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Extract Substring": {
  "purpose": "Pulls out a portion of text from a field using start position and length.",
  "phase": "local runtime",
  "errors": [
   "negative start"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Combine Multiple Fields": {
  "purpose": "Joins two or more fields into one with optional separator text between them.",
  "phase": "local runtime",
  "errors": [
   "empty field list"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Round Numeric Value": {
  "purpose": "Rounds a number to a specified number of decimal places or to the nearest whole number.",
  "phase": "local runtime",
  "errors": [
   "not a number"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Trim Whitespace": {
  "purpose": "Removes leading and trailing spaces or line breaks from a text field.",
  "phase": "local runtime",
  "errors": [
   "a number is not text"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Change Text Case": {
  "purpose": "Converts text to uppercase, lowercase, or title case as specified.",
  "phase": "local runtime",
  "errors": [
   "unknown case"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Generate Unique Identifier": {
  "purpose": "Creates a unique code for each new record from a prefix and a counter saved with the table.",
  "phase": "local runtime",
  "errors": [
   "record is not a record",
   "counter name is not allowed"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Extract Domain From Email": {
  "purpose": "Pulls the domain portion from an email address field for grouping or filtering.",
  "phase": "local runtime",
  "errors": [
   "no at sign",
   "blank"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Format Phone Number": {
  "purpose": "Standardizes phone numbers to a consistent display format with area code and separators.",
  "phase": "local runtime",
  "errors": [
   "too few digits"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Filter Records By Condition": {
  "purpose": "Keeps only the records in the current list that meet one or more conditions and drops the rest.",
  "phase": "local runtime",
  "errors": [
   "bad condition structure",
   "records must be a list"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Sort Records By Field": {
  "purpose": "Arranges the records in the current list in ascending or descending order of one or more fields.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "fields must be provided"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Group Records By Value": {
  "purpose": "Organizes records into named groups based on a shared field value or category.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "field must be provided"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Remove Duplicate Records": {
  "purpose": "Identifies and removes records with matching values in specified fields from the list.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "fields must be provided"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Paginate Record List": {
  "purpose": "Splits a list into fixed-size pages and returns one page at a time.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "page must be positive"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Take Record Range": {
  "purpose": "Returns part of a list of records, from a start position to an end position.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "start must be non-negative"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Find First Matching Record": {
  "purpose": "Searches a list and returns the first record that meets the specified condition.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "condition must be valid"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Flag Unusual Records": {
  "purpose": "Marks records whose value falls outside a normal range the builder sets, such as far above the average.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "field must be provided"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Merge Two Lists": {
  "purpose": "Combines two lists of records into one list, optionally dropping repeated records.",
  "phase": "local runtime",
  "errors": [
   "list_a must be a list",
   "list_b must be a list"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Pick Field From Records": {
  "purpose": "Takes one named field out of every record and gives the values as a list, for example the ids of a list of records.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "a field name is needed"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Filter Records By Date": {
  "purpose": "Keeps the records whose date field is before, after or on a date that arrives while the app runs, such as today.",
  "phase": "local runtime",
  "errors": [
   "a record date that is not a date",
   "the compare date is not a date",
   "unknown operator",
   "records must be a list"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate Sum Of Field": {
  "purpose": "Adds up numeric values from a specified field across all records in a list.",
  "phase": "local runtime",
  "errors": [
   "not a list",
   "non-numeric value"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate Average Value": {
  "purpose": "Computes the mean of numeric values from a field across a set of records.",
  "phase": "local runtime",
  "errors": [
   "not a list"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate Percentage Of Total": {
  "purpose": "Divides a value by a sum and expresses the result as a percentage.",
  "phase": "local runtime",
  "errors": [
   "divide by zero",
   "not a number"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Find Smallest Or Largest Value": {
  "purpose": "Finds the smallest or the largest number in a field across a list of records; a setting picks which.",
  "phase": "local runtime",
  "errors": [
   "empty list",
   "not a list",
   "unknown mode"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate Running Total": {
  "purpose": "Adds each value to the sum of all previous values in sequence.",
  "phase": "local runtime",
  "errors": [
   "not a list",
   "non-numeric value"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate Stock Level": {
  "purpose": "Computes current inventory by subtracting outgoing quantity from incoming quantity and starting balance.",
  "phase": "local runtime",
  "errors": [
   "not a number"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Count Records Matching Condition": {
  "purpose": "Counts the records in the current list, or only those that meet a condition.",
  "phase": "local runtime",
  "errors": [
   "not a list",
   "bad condition"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate Reorder Quantity": {
  "purpose": "Works out the next order amount from past usage with a plain formula, such as average use times lead time.",
  "phase": "local runtime",
  "errors": [
   "not a number",
   "negative use"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate From Two Values": {
  "purpose": "Adds, subtracts, multiplies or divides two numbers, such as stock counted minus stock on record.",
  "phase": "local runtime",
  "errors": [
   "divide by zero",
   "unknown operation"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Change Value By Percent": {
  "purpose": "Raises or lowers an amount by a percentage, for example to add tax or take off a discount.",
  "phase": "local runtime",
  "errors": [
   "not a number",
   "negative percent"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate Percentage Change": {
  "purpose": "Shows how much a value rose or fell compared with an earlier value, as a percentage.",
  "phase": "local runtime",
  "errors": [
   "old value is zero",
   "not a number"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Compare Two Numbers": {
  "purpose": "Answers yes or no to a comparison of two numbers, such as stock at or below the reorder level.",
  "phase": "local runtime",
  "errors": [
   "unknown operator",
   "not a number"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Split Text By Separator": {
  "purpose": "Splits text into separate values wherever a separator such as a comma, tab or vertical bar appears.",
  "phase": "local runtime",
  "errors": [
   "a number is not text",
   "empty separator"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Search Text For Pattern": {
  "purpose": "Finds whether a text field contains a specified word, phrase, or pattern.",
  "phase": "local runtime",
  "errors": [
   "bad regex",
   "nested repeat could hang",
   "text too long for a pattern with one repeat"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Replace Text In Field": {
  "purpose": "Substitutes all occurrences of specified text with replacement text in a field.",
  "phase": "local runtime",
  "errors": [
   "a number is not text",
   "nothing to find"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Split Text Into Lines": {
  "purpose": "Breaks multi-line text into separate strings, one per line, for individual processing.",
  "phase": "local runtime",
  "errors": [
   "a number is not text"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Fill Text Template": {
  "purpose": "Inserts field values into a template with placeholders to generate formatted text output.",
  "phase": "local runtime",
  "errors": [
   "record is not a record",
   "template is not text"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Extract Number From Text": {
  "purpose": "Finds the first whole or decimal number in a text field and ignores the other characters.",
  "phase": "local runtime",
  "errors": [
   "no number found"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Remove Special Characters": {
  "purpose": "Strips out non-alphanumeric characters from text, keeping only letters, numbers, and spaces.",
  "phase": "local runtime",
  "errors": [
   "a number is not text"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Label Text By Keywords": {
  "purpose": "Gives each text record a label by matching keywords from a list the builder sets.",
  "phase": "local runtime",
  "errors": [
   "empty keywords"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate Date Difference": {
  "purpose": "Computes the number of days, hours, or minutes between two dates or timestamps.",
  "phase": "local runtime",
  "errors": [
   "not a date",
   "unknown unit"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Shift Date By Time": {
  "purpose": "Moves a date forward or backward by a number of days, hours, or minutes; a setting picks the direction.",
  "phase": "local runtime",
  "errors": [
   "not a date",
   "not a number",
   "unknown direction"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Compare Two Dates": {
  "purpose": "Determines whether one date is before, after, or equal to another date.",
  "phase": "local runtime",
  "errors": [
   "not a date"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Calculate Working Days": {
  "purpose": "Counts weekdays between two dates, excluding weekends and optionally holidays.",
  "phase": "local runtime",
  "errors": [
   "not a date"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Get Current Date And Time": {
  "purpose": "Returns the present date and time when the card executes during preview.",
  "phase": "local runtime",
  "errors": [
   "None: this card has no known problem"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Merge Two Records": {
  "purpose": "Combines fields from two records into one, with options for handling duplicate field names.",
  "phase": "local runtime",
  "errors": [
   "record_a must be a record",
   "record_b must be a record"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Build Record From Fields": {
  "purpose": "Creates a new record by selecting and assembling individual field values.",
  "phase": "local runtime",
  "errors": [
   "fields must be a record",
   "fields cannot be a list"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Rename Record Fields": {
  "purpose": "Changes field names in a record to new names while keeping values unchanged.",
  "phase": "local runtime",
  "errors": [
   "record must be a record",
   "mapping must be a record"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Keep Only Selected Fields": {
  "purpose": "Keeps only the named fields of a record and drops all the others.",
  "phase": "local runtime",
  "errors": [
   "record must be a record",
   "fields must be a list"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Join Records Into List": {
  "purpose": "Collects multiple individual records into a single list for batch processing.",
  "phase": "local runtime",
  "errors": [
   "record_1 must be a record",
   "record_2 must be a record"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Build Summary Record": {
  "purpose": "Puts up to four values under labels in one record and in label and value rows, ready for a summary table.",
  "phase": "local runtime",
  "errors": [
   "nothing to summarise",
   "two labels the same",
   "labels must be a list of text"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Set Field Of Record": {
  "purpose": "Gives a record one field with the value that arrives; without a record it makes a new one, ready for Update Existing Record.",
  "phase": "local runtime",
  "errors": [
   "a field name is needed",
   "the record must be a record"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Route By Status Value": {
  "purpose": "Sends a record to the output for its status value; records with any other status go to a no-match output.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "routes must be a dict"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Route By Numeric Range": {
  "purpose": "Sends a record to the output whose number range it falls in; records outside every range go to a no-match output.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "ranges must be a list"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Route By Text Match": {
  "purpose": "Sends a record to an output when a text field matches a chosen value; other records go to a no-match output.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "match_port required"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Route By Field Presence": {
  "purpose": "Sends a record one way if a field has a value and another way if it is empty.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "field name required"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Route By Date Comparison": {
  "purpose": "Sends a record to an output depending on whether a date is in the past, today or in the future.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "not a date"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Route By Category": {
  "purpose": "Sends a record to the output for its category or type; records with an unlisted category go to a no-match output.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "categories must be a dict"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Route By List Membership": {
  "purpose": "Sends a record one way if a field value appears in a reference list and another way if it does not.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "reference_list must be a list"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Branch On Yes/No": {
  "purpose": "Sends the value out of the yes port when the answer is yes and out of the no port when it is no.",
  "phase": "local runtime",
  "errors": [
   "a text is not a yes or no",
   "a number is not a yes or no"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Handle Error Without Stopping": {
  "purpose": "Catches a failure in a step so the rest of the flow can carry on along an error path.",
  "phase": "local runtime",
  "errors": [
   "value must be provided",
   "check_field must be a string"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Set Default Value On Error": {
  "purpose": "Provides a fallback value when a field calculation or transformation fails.",
  "phase": "local runtime",
  "errors": [
   "default is required",
   "default cannot be None"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Retry Failed Step": {
  "purpose": "Runs a failed local step again a set number of times, only if it is safe to repeat, then follows the error path.",
  "phase": "local runtime",
  "errors": [
   "step must be callable",
   "max_attempts must be positive"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Log Error Details": {
  "purpose": "Records information about a failure for review without stopping the application flow.",
  "phase": "local runtime",
  "errors": [
   "error must be provided",
   "kind must be non-empty"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Flag Record With Error": {
  "purpose": "Marks a record as having encountered a problem and continues processing remaining records.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "error_code required when has_error is true"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Skip Invalid Record": {
  "purpose": "Removes a record from further processing when it fails validation or transformation.",
  "phase": "local runtime",
  "errors": [
   "record must be a dict",
   "condition must be a dict"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Collect Error Records": {
  "purpose": "Gathers all records that encountered errors into a separate list for review.",
  "phase": "local runtime",
  "errors": [
   "records must be a list",
   "error_flag required"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Define Data Table": {
  "purpose": "Creates a new table with a name and description to hold records in the app.",
  "phase": "build time",
  "errors": [
   "bad table name",
   "table exists"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Add Field To Table": {
  "purpose": "Adds a named column to a table with a data type, and optional simple rules such as required or a number range.",
  "phase": "build time",
  "errors": [
   "no such table",
   "bad field name"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Set Field Default Value": {
  "purpose": "Assigns a default value that fills automatically when creating a new record in the table.",
  "phase": "build time",
  "errors": [
   "no such table",
   "no such field"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": true
 },
 "Link Tables By Relationship": {
  "purpose": "Connects two tables so records in one can reference records in the other.",
  "phase": "build time",
  "errors": [
   "no such from table",
   "no such to table"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Define Choice List": {
  "purpose": "Creates a dropdown list of allowed values that a field can use across the app.",
  "phase": "build time",
  "errors": [
   "no such table",
   "empty choices"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Add Calculated Field": {
  "purpose": "Defines a field whose value is worked out from other fields in the same record, using a formula the builder sets.",
  "phase": "build time",
  "errors": [
   "no such table",
   "bad field name"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Enable Change History Tracking": {
  "purpose": "Makes a table keep the last few versions of each record, with when each change was made.",
  "phase": "build time",
  "errors": [
   "no such table",
   "negative limit"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": true
 },
 "Define App Settings": {
  "purpose": "Keeps the owner's app-wide options, such as default currency or reorder level, in one saved settings record.",
  "phase": "build time",
  "errors": [
   "not a record",
   "empty settings"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": true
 },
 "Create New Record": {
  "purpose": "Adds a single record to a table with values the user provides or maps from inputs.",
  "phase": "local runtime",
  "errors": [
   "missing required field",
   "table does not exist"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Read Record By ID": {
  "purpose": "Retrieves one record from a table using its unique identifier.",
  "phase": "local runtime",
  "errors": [
   "record not found",
   "table does not exist"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Update Existing Record": {
  "purpose": "Changes field values in a record the user selects or identifies.",
  "phase": "local runtime",
  "errors": [
   "record not found",
   "changes not a record"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Delete Record": {
  "purpose": "Removes a record from the table permanently or marks it as deleted if protected.",
  "phase": "local runtime",
  "errors": [
   "record not found",
   "table does not exist"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Create Multiple Records": {
  "purpose": "Adds several records to a table at once from a list or imported data.",
  "phase": "local runtime",
  "errors": [
   "one record fails, none inserted",
   "records not a list"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Create Or Update Record": {
  "purpose": "Creates a record if no saved record has the same key value, or updates that record if one does.",
  "phase": "local runtime",
  "errors": [
   "key field missing from values",
   "values not a record"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": true
 },
 "Archive Or Restore Record": {
  "purpose": "Moves a record to inactive status without deleting it, or returns an archived record to active status; a setting picks which.",
  "phase": "local runtime",
  "errors": [
   "record not found",
   "table does not exist",
   "unknown action"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": true
 },
 "Copy Record": {
  "purpose": "Creates a new record by copying an existing one, so the user can change a few fields.",
  "phase": "local runtime",
  "errors": [
   "record not found",
   "changes not a record"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Update Field Across Records": {
  "purpose": "Changes one field to a new value in several selected or filtered records at once.",
  "phase": "local runtime",
  "errors": [
   "ids not a list",
   "field name empty"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Delete Multiple Records": {
  "purpose": "Removes several selected or filtered records at once after a confirmation.",
  "phase": "local runtime",
  "errors": [
   "ids not a list",
   "table does not exist"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Restore Previous Record Version": {
  "purpose": "Puts a record back to an earlier kept version, such as how it was before its last saved change.",
  "phase": "local runtime",
  "errors": [
   "record not found",
   "nothing to go back to",
   "version not found"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Query Saved Records By Criteria": {
  "purpose": "Reads the saved records of a table that match one or more conditions, joined with AND or OR.",
  "phase": "local runtime",
  "errors": [
   "invalid condition format",
   "table does not exist"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Join Related Tables": {
  "purpose": "Combines records from two related tables into one result set for display or export.",
  "phase": "local runtime",
  "errors": [
   "left records not a list",
   "right table does not exist"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Search Saved Records By Text": {
  "purpose": "Finds saved records where any text field contains the words or phrase the user enters.",
  "phase": "local runtime",
  "errors": [
   "query not a string",
   "table does not exist"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Group And Summarize Saved Data": {
  "purpose": "Groups saved records by a field and calculates totals, averages or counts for each group.",
  "phase": "local runtime",
  "errors": [
   "table does not exist",
   "aggregates not a list"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Set Primary Key Field": {
  "purpose": "Designates a field as the unique identifier that every record must have.",
  "phase": "build time",
  "errors": [
   "no such table",
   "field not unique"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": true
 },
 "Enforce Unique Field Value": {
  "purpose": "Makes the saved table itself refuse two records with the same value in the specified field.",
  "phase": "build time",
  "errors": [
   "no such table",
   "no such field"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": true
 },
 "Reference Linked Record": {
  "purpose": "Makes sure a field value points to a record that exists in the linked table.",
  "phase": "local runtime",
  "errors": [
   "reference not found",
   "required reference is null"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Prevent Accidental Delete": {
  "purpose": "Blocks deletion of a record if other records reference it or a condition is met.",
  "phase": "local runtime",
  "errors": [
   "no such table",
   "record not found"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Import Records": {
  "purpose": "Loads records into a table from a CSV or JSON file the user selects; files that are too large are refused.",
  "phase": "local runtime",
  "errors": [
   "file too large",
   "JSON file too large",
   "too many rows",
   "invalid JSON"
  ],
  "effects": [
   "Writes saved records",
   "Reads a text file the user picks"
  ],
  "idempotent": false
 },
 "Export Table": {
  "purpose": "Saves a whole table, the records matching a filter, or the records on screen to a CSV or JSON file the user picks.",
  "phase": "local runtime",
  "errors": [
   "no such table",
   "unknown format"
  ],
  "effects": [
   "Reads saved records",
   "Writes a text file"
  ],
  "idempotent": true
 },
 "Load Sample Data Set": {
  "purpose": "Fills a table with example records so the user can test the app immediately.",
  "phase": "build time",
  "errors": [
   "no such table",
   "not a list"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Read Chosen File": {
  "purpose": "Passes on the text of the file the user chose, after checking its name, type and size.",
  "phase": "local runtime",
  "errors": [
   "no file chosen",
   "file name with a folder in it",
   "type not allowed",
   "file too large"
  ],
  "effects": [
   "Reads a text file the user picks"
  ],
  "idempotent": true
 },
 "Check Field Is Required": {
  "purpose": "Stops the user if a mandatory field is left empty before saving or submitting.",
  "phase": "local runtime",
  "errors": [
   "empty text fails",
   "whitespace fails",
   "none fails"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Validate Field Type": {
  "purpose": "Confirms a field contains the correct data type such as number, text, or date.",
  "phase": "local runtime",
  "errors": [
   "text when number expected",
   "text when date expected"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Match Format Pattern": {
  "purpose": "Checks a field against a pattern like email address, phone number, or code format.",
  "phase": "local runtime",
  "errors": [
   "bad email format",
   "bad phone format",
   "custom pattern fails"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Validate Number Range": {
  "purpose": "Ensures a numeric field falls between a minimum and maximum value.",
  "phase": "local runtime",
  "errors": [
   "below minimum",
   "above maximum"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Check Text Length": {
  "purpose": "Verifies a text field meets minimum or maximum character count limits.",
  "phase": "local runtime",
  "errors": [
   "too short",
   "too long"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Validate Against Allowed List": {
  "purpose": "Confirms a field value exists in a predefined list of acceptable options.",
  "phase": "local runtime",
  "errors": [
   "value not in list",
   "empty list rejects"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Reject Future Date": {
  "purpose": "Prevents a date field from being set to a date beyond today.",
  "phase": "local runtime",
  "errors": [
   "future date is rejected",
   "far future date is rejected"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Compare Two Fields": {
  "purpose": "Checks whether two fields meet a condition like greater than, equal to, or not matching.",
  "phase": "local runtime",
  "errors": [
   "greater than fails",
   "equal fails"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Verify Sum Equals Total": {
  "purpose": "Confirms that line item amounts add up to a specified total field.",
  "phase": "local runtime",
  "errors": [
   "sum mismatch",
   "total too high"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Require Either Or Field": {
  "purpose": "Ensures at least one of two fields is filled, but not necessarily both.",
  "phase": "local runtime",
  "errors": [
   "both empty",
   "both none"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Require Dependent Field": {
  "purpose": "Makes a second field mandatory, and marks it required on screen, only when a first field has a certain value.",
  "phase": "local runtime",
  "errors": [
   "trigger value present but dependent empty",
   "trigger value present dependent none"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Validate Date Order": {
  "purpose": "Confirms a start date comes before an end date or ship date follows order date.",
  "phase": "local runtime",
  "errors": [
   "end before start",
   "same date not allowed"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Prevent Negative Stock": {
  "purpose": "Blocks inventory updates that would result in stock quantity falling below zero.",
  "phase": "local runtime",
  "errors": [
   "would go negative",
   "already negative"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Flag Reorder Level Reached": {
  "purpose": "Signals when inventory quantity drops to or below the reorder threshold.",
  "phase": "local runtime",
  "errors": [
   "missing quantity field"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Require Approval Above Amount": {
  "purpose": "Marks an order or transaction for manual approval if value exceeds a set limit.",
  "phase": "local runtime",
  "errors": [
   "non-numeric amount"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Prevent Duplicate Order": {
  "purpose": "Prevents creating a new order when one with the same key details, such as customer, item and date, already exists.",
  "phase": "local runtime",
  "errors": [
   "duplicate customer item and date",
   "missing key field"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Enforce Lead Time Limit": {
  "purpose": "Ensures a delivery or completion date allows enough days from the order date.",
  "phase": "local runtime",
  "errors": [
   "insufficient lead time",
   "delivery before order"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Check Valid Status Transition": {
  "purpose": "Confirms a status change follows allowed steps like pending to shipped to delivered.",
  "phase": "local runtime",
  "errors": [
   "invalid transition",
   "unknown old status"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Show Or Hide Field": {
  "purpose": "Decides whether a field appears on screen based on another field or record state.",
  "phase": "local runtime",
  "errors": [
   "missing record"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Enable Or Disable Field": {
  "purpose": "Controls whether a field can be edited depending on conditions like record status.",
  "phase": "local runtime",
  "errors": [
   "missing record"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Confirm Destructive Action": {
  "purpose": "Asks the user to confirm before a high-impact step, such as deleting several records.",
  "phase": "local runtime",
  "errors": [
   "not confirmed blocks action",
   "single item requires confirmation when flag set"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Stop On Error Threshold": {
  "purpose": "Halts processing when the count of validation or import errors exceeds a set limit.",
  "phase": "local runtime",
  "errors": [
   "exceeds threshold stops",
   "exceeds percentage threshold stops"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "App Start": {
  "purpose": "The one place every flow of the app begins: its event output starts the first cards when the app starts.",
  "phase": "local runtime",
  "errors": [
   "cannot run outside preview",
   "the note must be text"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "App End": {
  "purpose": "Marks a place where the app finishes; when a flow reaches it, the finish is written to the event log.",
  "phase": "local runtime",
  "errors": [
   "nothing reached the end",
   "the message must be text"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Run When Button Pressed": {
  "purpose": "Starts a flow when the user clicks a button in the application interface.",
  "phase": "local runtime",
  "errors": [
   "cannot run outside preview"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Run When Form Submitted": {
  "purpose": "Starts a flow when the user submits a form with input values.",
  "phase": "local runtime",
  "errors": [
   "cannot run outside preview"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Run When Page Opened": {
  "purpose": "Starts a flow when the user navigates to a specific page in the application.",
  "phase": "local runtime",
  "errors": [
   "cannot run outside preview"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Run When Record Selected": {
  "purpose": "Starts a flow when the user chooses a record from a list or table.",
  "phase": "local runtime",
  "errors": [
   "cannot run outside preview"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Run On A Timer": {
  "purpose": "Runs a flow once after a delay, or again and again at a fixed interval, only while the app preview is running.",
  "phase": "local runtime",
  "errors": [
   "last_fired is not a date",
   "cannot run outside preview",
   "negative interval not allowed"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Run At App Start": {
  "purpose": "Runs a flow automatically when the app preview begins running.",
  "phase": "local runtime",
  "errors": [
   "cannot run outside preview"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Run When Record Created": {
  "purpose": "Starts a flow when a new record is added while the app preview is running.",
  "phase": "local runtime",
  "errors": [
   "table does not exist",
   "not in preview"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Run When Record Changed": {
  "purpose": "Starts a flow when an existing record is updated while the app preview is running.",
  "phase": "local runtime",
  "errors": [
   "table missing",
   "not preview"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Run When Record Deleted": {
  "purpose": "Starts a flow when a record is removed while the app preview is running.",
  "phase": "local runtime",
  "errors": [
   "table not found",
   "requires preview"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Run When Value Crosses Threshold": {
  "purpose": "Starts a flow when a numeric field goes above or below a limit while the app preview is running.",
  "phase": "local runtime",
  "errors": [
   "table missing",
   "not preview"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Run Steps In Sequence": {
  "purpose": "Runs the connected steps one after another, in the order the user set.",
  "phase": "local runtime",
  "errors": [
   "not a list",
   "too many steps"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Wait For All Steps To Complete": {
  "purpose": "Waits until every branch the flow actually took has finished, then carries on.",
  "phase": "local runtime",
  "errors": [
   "not a list",
   "too many branches"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Wait For Condition With Timeout": {
  "purpose": "Pauses until a condition becomes true or the required time limit runs out, whichever comes first.",
  "phase": "local runtime",
  "errors": [
   "negative timeout",
   "negative elapsed"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Repeat For Each List Item": {
  "purpose": "Runs the connected steps once for each record in a list, up to a limit set when building.",
  "phase": "local runtime",
  "errors": [
   "not a list",
   "too many items"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Build Order Request": {
  "purpose": "Formats order data into a structured request ready for a person to submit to a supplier.",
  "phase": "a person brings the answer",
  "errors": [
   "not a record",
   "unknown format"
  ],
  "effects": [
   "Puts a message in the outbox"
  ],
  "idempotent": true
 },
 "Build Shipment Notice": {
  "purpose": "Formats shipment details into a notice ready for a person to send to a recipient.",
  "phase": "a person brings the answer",
  "errors": [
   "not a record",
   "empty shipment"
  ],
  "effects": [
   "Puts a message in the outbox"
  ],
  "idempotent": true
 },
 "Build Supplier Message": {
  "purpose": "Formats supplier communication data into a message ready for a person to send.",
  "phase": "a person brings the answer",
  "errors": [
   "not a record",
   "empty message"
  ],
  "effects": [
   "Puts a message in the outbox"
  ],
  "idempotent": true
 },
 "Build Spreadsheet Export": {
  "purpose": "Formats records into a table ready for a person to paste into a spreadsheet.",
  "phase": "a person brings the answer",
  "errors": [
   "not a list",
   "headers not list"
  ],
  "effects": [
   "Puts a message in the outbox"
  ],
  "idempotent": true
 },
 "Build Email Text": {
  "purpose": "Formats data into email-ready text ready for a person to copy and send.",
  "phase": "a person brings the answer",
  "errors": [
   "not a record",
   "template missing key"
  ],
  "effects": [
   "Puts a message in the outbox"
  ],
  "idempotent": true
 },
 "Build Data File": {
  "purpose": "Formats records into a file ready for a person to upload to another tool.",
  "phase": "a person brings the answer",
  "errors": [
   "not a list",
   "unknown format"
  ],
  "effects": [
   "Puts a message in the outbox"
  ],
  "idempotent": true
 },
 "Show Manual Steps": {
  "purpose": "Displays step-by-step instructions for a person to follow outside the app.",
  "phase": "a person brings the answer",
  "errors": [
   "empty steps list",
   "steps is not a list"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Show Copyable Text": {
  "purpose": "Displays text in a copyable block for a person to paste elsewhere.",
  "phase": "a person brings the answer",
  "errors": [
   "empty text",
   "text is None"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Show Action Checklist": {
  "purpose": "Displays a checklist of tasks for a person to complete outside the app.",
  "phase": "a person brings the answer",
  "errors": [
   "empty items list",
   "items is not a list"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Show Waiting Item": {
  "purpose": "Displays an item paused until a person completes an outside action.",
  "phase": "a person brings the answer",
  "errors": [
   "missing key field",
   "item is not a dict"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Show Pending Reminder": {
  "purpose": "Displays a reminder of actions still waiting for a person to complete outside.",
  "phase": "a person brings the answer",
  "errors": [
   "empty items list",
   "items is not a list"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Enter Outside Result": {
  "purpose": "Shows a form where a person types the result of an outside action, such as a reference number or confirmed quantity.",
  "phase": "a person brings the answer",
  "errors": [
   "invalid field type",
   "item is not a dict"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Import Result File": {
  "purpose": "Lets a person pick and import a result file from an outside action.",
  "phase": "a person brings the answer",
  "errors": [
   "item missing key",
   "accepted_types not a list"
  ],
  "effects": [
   "Shows something on the screen",
   "Reads a text file the user picks"
  ],
  "idempotent": true
 },
 "Match Result To Item": {
  "purpose": "Matches a result entered by a person to the waiting item that triggered it.",
  "phase": "a person brings the answer",
  "errors": [
   "no matching item",
   "result missing item_key"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Reject Invalid Result": {
  "purpose": "Rejects a result entered by a person if it is stale or does not match.",
  "phase": "a person brings the answer",
  "errors": [
   "result missing item_key",
   "item missing key"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Reconcile Stale Result": {
  "purpose": "Shows what changed in a record since an outside action began, and lets the user accept or discard the result.",
  "phase": "a person brings the answer",
  "errors": [
   "old_item missing key",
   "current_item not a dict"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Resume After Result": {
  "purpose": "Continues the flow after a person enters a result from an outside action.",
  "phase": "a person brings the answer",
  "errors": [
   "result is not a dict",
   "item missing key"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Mark Item Outcome": {
  "purpose": "Marks an item as done or failed based on the result a person entered.",
  "phase": "a person brings the answer",
  "errors": [
   "item missing key",
   "invalid outcome"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Log Outside Action": {
  "purpose": "Records a history entry when a person completes an outside action.",
  "phase": "a person brings the answer",
  "errors": [
   "item missing key",
   "result not a dict"
  ],
  "effects": [
   "Writes saved records"
  ],
  "idempotent": false
 },
 "Show Still Pending": {
  "purpose": "Displays items still waiting for a person to complete outside actions.",
  "phase": "a person brings the answer",
  "errors": [
   "items not a list",
   "item missing status"
  ],
  "effects": [
   "Reads saved records"
  ],
  "idempotent": true
 },
 "Suggest Record Layout": {
  "purpose": "Proposes field names and types for a new record table at build time based on the app description.",
  "phase": "build time",
  "errors": [
   "missing fields list",
   "unknown field type"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Draft Sample Records": {
  "purpose": "Generates example rows for testing at build time using the defined record structure.",
  "phase": "build time",
  "errors": [
   "missing records list",
   "record missing required field"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Propose Field Mappings": {
  "purpose": "Suggests how imported columns match record fields at build time by comparing names and types.",
  "phase": "build time",
  "errors": [
   "missing mappings list",
   "invalid confidence level"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Draft Validation Rules": {
  "purpose": "Creates initial field validation logic at build time from field names and intended data types.",
  "phase": "build time",
  "errors": [
   "missing rules list",
   "unknown check type"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Draft Acceptance Checklist": {
  "purpose": "Proposes, at build time, a checklist of things to try in the finished app, based on the cards used.",
  "phase": "build time",
  "errors": [
   "missing checklist",
   "invalid category"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Explain App In Plain Words": {
  "purpose": "Writes, at build time, a short plain-language description of how the connected cards work together.",
  "phase": "build time",
  "errors": [
   "missing explanation",
   "explanation too long"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Draft Field Help Text": {
  "purpose": "Writes, at build time, short help text for each input field from its name and type.",
  "phase": "build time",
  "errors": [
   "missing help list",
   "help text too long"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Prepare AI Prompt": {
  "purpose": "Formats the fields the user picks into a question to copy into an outside AI tool, within a length limit.",
  "phase": "a person brings the answer",
  "errors": [
   "prompt exceeds max length",
   "missing required field"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Accept AI Answer": {
  "purpose": "Receives text the user supplies from an AI tool and stores it in the specified format.",
  "phase": "a person brings the answer",
  "errors": [
   "empty answer",
   "invalid JSON format"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Check Answer Shape": {
  "purpose": "Checks, with simple rules, that the answer the user supplies from an AI tool has the expected format and structure before use.",
  "phase": "a person brings the answer",
  "errors": [
   "wrong type expected dict got list",
   "wrong type expected list got dict"
  ],
  "effects": [
   "Nothing is saved or sent"
  ],
  "idempotent": true
 },
 "Open Detail Screen": {
  "purpose": "Displays the full record view when the user selects an item from a list.",
  "phase": "local runtime",
  "errors": [
   "missing record",
   "record not a dict"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Go Back To List": {
  "purpose": "Returns the user to the previous list or overview screen.",
  "phase": "local runtime",
  "errors": [
   "empty screen name"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Open Pop-Up Panel": {
  "purpose": "Shows a temporary overlay window for quick edits or details without leaving the current screen.",
  "phase": "local runtime",
  "errors": [
   "missing content",
   "content not a view"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Summary Table": {
  "purpose": "Presents key totals and counts in a table layout for quick overview.",
  "phase": "local runtime",
  "errors": [
   "data not a list",
   "empty data"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Chart Over Time": {
  "purpose": "Displays a line or bar chart showing how a measure changes across dates or periods.",
  "phase": "local runtime",
  "errors": [
   "data not a list",
   "empty data"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Grouped Totals View": {
  "purpose": "Shows aggregated counts or sums organized by category or location.",
  "phase": "local runtime",
  "errors": [
   "data not a list",
   "empty data"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Exception List": {
  "purpose": "Lists low-stock, overdue or out-of-limit records that need attention.",
  "phase": "local runtime",
  "errors": [
   "records not a list"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 },
 "Print-Friendly Page": {
  "purpose": "Formats the current view for clean printing, without menus or navigation elements.",
  "phase": "local runtime",
  "errors": [
   "missing content",
   "content not a view"
  ],
  "effects": [
   "Shows something on the screen"
  ],
  "idempotent": true
 }
};
