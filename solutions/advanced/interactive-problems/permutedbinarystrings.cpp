// Problem: Permuted Binary Strings
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/3228
// Topic: interactive problems, one query per bit of the answer
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/interactive-problems/
// Idea: in query number k put b_j = bit k of (j - 1). The reply at place i is b_{a_i} = bit k of (a_i - 1),
// so every place learns one bit of its own value per query. ceil(log2 n) <= 10 queries give all of a_i - 1
// (2^10 = 1024 >= 1000). Flush every line (endl).
// Local judge: permutedbinarystrings.interactor.cpp (scripts/run_cpp_tests.py joins the two with pipes).

#include <cstdlib>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

// Send "? b", flush, return the permuted string. Exits if the judge closes the line.
string ask(const string &b) {
    cout << "? " << b << endl;  // endl = '\n' + flush
    string reply;
    if (!(cin >> reply)) exit(0);
    return reply;
}

int main() {
    int n;
    cin >> n;
    vector<int> a(n + 1, 0);  // a[i] - 1 is built bit by bit
    for (int k = 0; (1 << k) < n; ++k) {
        string b(n, '0');
        for (int j = 1; j <= n; ++j)
            if ((j - 1) >> k & 1) b[j - 1] = '1';
        string c = ask(b);
        for (int i = 1; i <= n; ++i)
            if (c[i - 1] == '1') a[i] |= 1 << k;  // c_i = b_{a_i} = bit k of a_i - 1
    }
    cout << '!';
    for (int i = 1; i <= n; ++i) cout << ' ' << a[i] + 1;
    cout << endl;
    return 0;
}
