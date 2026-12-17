package com.splitmate.splitmate.entity;

// How an expense is divided between the people sharing it
public enum SplitType {
    EQUAL,   // everyone pays the same
    EXACT,   // each person's amount is typed in
    PERCENT, // each person's percentage is typed in (adds up to 100)
    SHARES   // each person's number of shares, e.g. 2, 1, 1
}
