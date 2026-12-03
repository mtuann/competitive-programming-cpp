// Brute force for CSES 1725 Dice Probability: enumerate all 6^n sequences of throws (n <= 8), count those
// whose sum lies in [a, b], and print count / 6^n.
#include <iomanip>
#include <iostream>
using namespace std;

int n, a, b;
long long hit = 0;

void go(int i, int sum) {
    if (i == n) {
        hit += (a <= sum && sum <= b);
        return;
    }
    for (int f = 1; f <= 6; ++f) go(i + 1, sum + f);
}

int main() {
    cin >> n >> a >> b;
    go(0, 0);
    long double total = 1;
    for (int i = 0; i < n; ++i) total *= 6;
    cout << fixed << setprecision(6) << hit / total << '\n';
    return 0;
}
