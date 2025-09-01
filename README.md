# Exercise Planner

A simple React app for building a physical therapy recovery plan from a library of exercises stored in a `.docx` file. Upload your exercise library, search for individual exercises, add them to a plan, reorder the plan with drag‑and‑drop and export the finished plan as a PDF.

## Getting started

1. Install Node.js (>=18) if it isn't installed on your machine.
2. Navigate into the `exercise-planner` directory and install the dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm start
   ```

4. Open your browser to [http://localhost:3000](http://localhost:3000) to use the app.

## Usage

1. Click the **Choose File** input and select the `.docx` file that contains your exercise library. The parser treats heading tags (H1–H3) as exercise titles and collects the following paragraphs as the description and the first image as a thumbnail.
2. Use the search box to filter exercises by title.
3. Click **Add** next to an exercise to append it to your recovery plan.
4. In the **Your Plan** section, drag exercises up or down to reorder them.
5. Click **Export to PDF** to download the current plan as a PDF document.

Feel free to customize the code to add additional features such as sets, reps, tempo fields, or preset plans.