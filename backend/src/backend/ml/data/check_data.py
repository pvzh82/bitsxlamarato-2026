import pandas as pd


def main():
    files = [
        "pro_act/F_PROACT_FVC.csv",
        "pro_act/F_PROACT_SVC.csv",
        "pro_act/F_PROACT_LABS.csv",
        "pro_act/F_PROACT_ALSFRS.csv",
        "pro_act/F_PROACT_CONMEDS.csv",
        "pro_act/F_PROACT_RILUZOLE.csv",
        "pro_act/F_PROACT_DEATHDATA.csv",
        "pro_act/F_PROACT_TREATMENT.csv",
        "pro_act/F_PROACT_ALSHISTORY.csv",
        "pro_act/F_PROACT_ELESCORIAL.csv",
        "pro_act/F_PROACT_VITALSIGNS.csv",
        "pro_act/F_PROACT_DEMOGRAPHICS.csv",
        "pro_act/F_PROACT_ADVERSEEVENTS.csv",
        "pro_act/F_PROACT_FAMILYHISTORY.csv",
        "pro_act/F_PROACT_NEUROFILAMENT.csv",
        "pro_act/F_PROACT_MUSCLESTRENGTH.csv",
        "pro_act/F_PROACT_HANDGRIPSTRENGTH.csv",
    ]

    print(
        "========================\n"
        f"Columns from {len(files)} files:\n"
        "========================\n"
    )

    for file in files:
        df = pd.read_csv(file)
        print(f"Columns from file {file}:\n{df.columns}\n")


if __name__ == "__main__":
    main()
