from pathlib import Path

import pandas as pd


def main():
    csv_path = Path(__file__).parent / "clean_als_cohort.csv"
    clean_cohort = pd.read_csv(csv_path)

    columns = clean_cohort.columns
    print(f"({len(columns)}) Columns from clean_als_cohort:\n{columns}\n")

    print("General information:")
    clean_cohort.info()


if __name__ == "__main__":
    main()
