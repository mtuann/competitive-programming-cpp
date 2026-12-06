// Brute force for Kattis Calculator: evaluate straight from the definition of precedence, without a
// grammar. Remove the spaces; in [l, r) the operator applied LAST is the rightmost top-level (outside all
// parentheses) binary + or -, else the rightmost top-level * or /; split there and evaluate both sides.
// With no such operator, the range is "-" + something, "(" ... ")", or a number. A '-' is binary exactly
// when the character before it is a digit or ')'. O(length^2) per line, recursion depth O(length).
#include <cstdio>
#include <iostream>
#include <string>

using namespace std;

string s;

double eval(int l, int r) {
    int depth = 0, plusminus = -1, muldiv = -1;
    for (int i = l; i < r; ++i) {
        char c = s[i];
        if (c == '(') ++depth;
        else if (c == ')') --depth;
        else if (depth == 0) {
            bool binary = i > l && (isdigit((unsigned char)s[i - 1]) || s[i - 1] == ')');
            if ((c == '+' || c == '-') && binary) plusminus = i;
            if (c == '*' || c == '/') muldiv = i;
        }
    }
    int k = plusminus >= 0 ? plusminus : muldiv;
    if (k >= 0) {
        double a = eval(l, k), b = eval(k + 1, r);
        if (s[k] == '+') return a + b;
        if (s[k] == '-') return a - b;
        if (s[k] == '*') return a * b;
        return a / b;
    }
    if (s[l] == '-') return -eval(l + 1, r);
    if (s[l] == '(') return eval(l + 1, r - 1);  // no top-level operator: the parentheses wrap everything
    double v = 0;
    for (int i = l; i < r; ++i) v = v * 10 + (s[i] - '0');
    return v;
}

int main() {
    string line;
    while (getline(cin, line)) {
        s.clear();
        for (char c : line)
            if (c != ' ' && c != '\r') s += c;
        if (s.empty()) continue;
        printf("%.2f\n", eval(0, (int)s.size()) + 0.0);
    }
    return 0;
}
