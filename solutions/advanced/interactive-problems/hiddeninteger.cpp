// Problem: Hidden Integer
// Judge: CSES 3112
// Source URL: https://cses.fi/problemset/task/3112
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/interactive-problems/hiddeninteger/
// Interactive: a hidden 1 <= x <= 10^9; "? y" (1 <= y <= 10^9) gets YES when y < x, NO otherwise; at most
// 30 questions, then "! x".
// Idea: "y >= x" (the reply NO) is false for y < x and true from y = x on, so x is the first y with the reply
// NO: binary search over (0, 10^9] with virtual ends 0 (bad) and 10^9 (good), ceil(log2 10^9) = 30 questions.

#include <iostream>
#include <string>

using namespace std;

// Ask "? y", flush, and return true when the judge says NO (y >= x).
bool at_least_x(int y) {
    cout << "? " << y << endl;  // endl = '\n' + flush
    string reply;
    cin >> reply;
    return reply == "NO";
}

// Binary Search idiom: l is bad, r is good, the first true m is in (l, r]; pred is never called on l or r.
template <class Pred>
int first_true(int l, int r, Pred pred) {
    while (r - l > 1) {
        int mid = l + (r - l) / 2;
        if (pred(mid)) r = mid;
        else l = mid;
    }
    return r;
}

int main() {
    const int MAXX = 1000000000;
    int x = first_true(0, MAXX, at_least_x);  // 0: virtual bad (x >= 1), 10^9: virtual good (x <= 10^9)
    cout << "! " << x << endl;
    return 0;
}
